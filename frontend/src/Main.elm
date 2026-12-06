port module Main exposing (main)

{-| The frame: routing, the top bar and phone tab bar, toasts, the theme,
and a cache of visited pages so going back is instant (they refresh in the
background when reopened). Pages poll only while the tab is visible.
-}

import Api
import Beacon
import Browser
import Browser.Dom as Dom
import Browser.Events
import Browser.Navigation as Nav
import Dict exposing (Dict)
import Html exposing (Html, a, button, div, form, p, span, strong, text)
import Html.Attributes exposing (action, attribute, class, classList, href, method, type_)
import Html.Events exposing (onClick)
import Icon
import Json.Encode as E
import Page exposing (Ctx, Out(..), Tone(..))
import Pages.App
import Pages.Backups
import Pages.Dashboard
import Pages.Deploy
import Pages.Health
import Pages.Settings
import Process
import Route exposing (Route)
import Task
import Time
import Ui
import Url exposing (Url)


port out : E.Value -> Cmd msg


type alias Flags =
    { theme : String
    , now : Int
    }


type PageModel
    = DashboardP Pages.Dashboard.Model
    | AppP Pages.App.Model
    | DeployP Pages.Deploy.Model
    | BackupsP Pages.Backups.Model
    | HealthP Pages.Health.Model
    | SettingsP Pages.Settings.Model
    | NotFoundP


type alias Notice =
    { id : Int
    , tone : Tone
    , title : String
    , detail : Maybe String
    }


type alias Model =
    { key : Nav.Key
    , route : Route
    , page : PageModel
    , cache : Dict String PageModel
    , now : Time.Posix
    , zone : Time.Zone
    , origin : String
    , me : Maybe Api.Me
    , theme : String
    , toast : Maybe Notice
    , toastSeq : Int
    , menuOpen : Bool
    , visible : Bool
    }


type Msg
    = LinkClicked Browser.UrlRequest
    | UrlChanged Url
    | Now Time.Posix
    | GotZone Time.Zone
    | GotMe (Result Api.Error (Maybe Api.Me))
    | Visibility Browser.Events.Visibility
    | ToggleTheme
    | ToggleMenu
    | DismissToast Int
    | NoOp
    | DashboardMsg Pages.Dashboard.Msg
    | AppMsg Pages.App.Msg
    | DeployMsg Pages.Deploy.Msg
    | BackupsMsg Pages.Backups.Msg
    | HealthMsg Pages.Health.Msg
    | SettingsMsg Pages.Settings.Msg


main : Program Flags Model Msg
main =
    Browser.application
        { init = init
        , update = update
        , view = view
        , subscriptions = subscriptions
        , onUrlRequest = LinkClicked
        , onUrlChange = UrlChanged
        }


init : Flags -> Url -> Nav.Key -> ( Model, Cmd Msg )
init flags url key =
    let
        route =
            Route.fromUrl url

        ( page, cmd ) =
            open route

        origin =
            (case url.protocol of
                Url.Https ->
                    "https://"

                Url.Http ->
                    "http://"
            )
                ++ url.host
                ++ (case url.port_ of
                        Just p ->
                            ":" ++ String.fromInt p

                        Nothing ->
                            ""
                   )
    in
    ( { key = key
      , route = route
      , page = page
      , cache = Dict.empty
      , now = Time.millisToPosix flags.now
      , zone = Time.utc
      , origin = origin
      , me = Nothing
      , theme = flags.theme
      , toast = Nothing
      , toastSeq = 0
      , menuOpen = False
      , visible = True
      }
    , Cmd.batch [ cmd, Task.perform GotZone Time.here, Api.me GotMe ]
    )


ctxOf : Model -> Ctx
ctxOf model =
    { now = model.now, zone = model.zone, origin = model.origin, me = model.me }


open : Route -> ( PageModel, Cmd Msg )
open route =
    case route of
        Route.Dashboard ->
            Pages.Dashboard.init |> wrap DashboardP DashboardMsg

        Route.App name tab ->
            Pages.App.init name tab |> wrap AppP AppMsg

        Route.Deploy name id ->
            Pages.Deploy.init name id |> wrap DeployP DeployMsg

        Route.BackupsPage ->
            Pages.Backups.init |> wrap BackupsP BackupsMsg

        Route.Health ->
            Pages.Health.init |> wrap HealthP HealthMsg

        Route.SettingsPage ->
            Pages.Settings.init |> wrap SettingsP SettingsMsg

        Route.NotFound ->
            ( NotFoundP, Cmd.none )


wrap : (m -> PageModel) -> (msg -> Msg) -> ( m, Cmd msg ) -> ( PageModel, Cmd Msg )
wrap toPage toMsg ( m, c ) =
    ( toPage m, Cmd.map toMsg c )


refresh : PageModel -> Cmd Msg
refresh page =
    case page of
        DashboardP m ->
            Cmd.map DashboardMsg (Pages.Dashboard.refresh m)

        AppP m ->
            Cmd.map AppMsg (Pages.App.refresh m)

        DeployP m ->
            Cmd.map DeployMsg (Pages.Deploy.refresh m)

        BackupsP m ->
            Cmd.map BackupsMsg (Pages.Backups.refresh m)

        HealthP m ->
            Cmd.map HealthMsg (Pages.Health.refresh m)

        SettingsP m ->
            Cmd.map SettingsMsg (Pages.Settings.refresh m)

        NotFoundP ->
            Cmd.none


toTop : Cmd Msg
toTop =
    Task.perform (\_ -> NoOp) (Dom.setViewport 0 0)


update : Msg -> Model -> ( Model, Cmd Msg )
update msg model =
    case msg of
        LinkClicked (Browser.Internal url) ->
            case ( Route.fromUrl url, model.route ) of
                ( Route.App a _, Route.App b _ ) ->
                    -- Switching an app's tabs replaces the entry, so Back
                    -- leaves the app instead of stepping through its tabs.
                    if a == b then
                        ( model, Nav.replaceUrl model.key (Url.toString url) )

                    else
                        ( { model | menuOpen = False }, Nav.pushUrl model.key (Url.toString url) )

                _ ->
                    ( { model | menuOpen = False }, Nav.pushUrl model.key (Url.toString url) )

        LinkClicked (Browser.External href) ->
            ( model, Nav.load href )

        UrlChanged url ->
            navigate (Route.fromUrl url) model

        Now t ->
            ( { model | now = t }, Cmd.none )

        GotZone z ->
            ( { model | zone = z }, Cmd.none )

        GotMe r ->
            case r of
                Ok me ->
                    ( { model | me = me }, Cmd.none )

                Err Api.Unauthorized ->
                    ( model, Nav.load "/login" )

                Err _ ->
                    ( model, Cmd.none )

        Visibility v ->
            let
                visible =
                    v == Browser.Events.Visible
            in
            ( { model | visible = visible }
            , if visible && not model.visible then
                Cmd.batch [ refresh model.page, Task.perform Now Time.now ]

              else
                Cmd.none
            )

        ToggleTheme ->
            let
                next =
                    if model.theme == "dark" then
                        "light"

                    else
                        "dark"
            in
            ( { model | theme = next }, out (E.object [ ( "kind", E.string "theme" ), ( "value", E.string next ) ]) )

        ToggleMenu ->
            ( { model | menuOpen = not model.menuOpen }, Cmd.none )

        DismissToast id ->
            ( if Maybe.map .id model.toast == Just id then
                { model | toast = Nothing }

              else
                model
            , Cmd.none
            )

        NoOp ->
            ( model, Cmd.none )

        DashboardMsg m ->
            case model.page of
                DashboardP p ->
                    Pages.Dashboard.update (ctxOf model) m p |> step DashboardP DashboardMsg model

                _ ->
                    ( model, Cmd.none )

        AppMsg m ->
            case model.page of
                AppP p ->
                    Pages.App.update (ctxOf model) m p |> step AppP AppMsg model

                _ ->
                    ( model, Cmd.none )

        DeployMsg m ->
            case model.page of
                DeployP p ->
                    Pages.Deploy.update (ctxOf model) m p |> step DeployP DeployMsg model

                _ ->
                    ( model, Cmd.none )

        BackupsMsg m ->
            case model.page of
                BackupsP p ->
                    Pages.Backups.update (ctxOf model) m p |> step BackupsP BackupsMsg model

                _ ->
                    ( model, Cmd.none )

        HealthMsg m ->
            case model.page of
                HealthP p ->
                    Pages.Health.update (ctxOf model) m p |> step HealthP HealthMsg model

                _ ->
                    ( model, Cmd.none )

        SettingsMsg m ->
            case model.page of
                SettingsP p ->
                    Pages.Settings.update (ctxOf model) m p |> step SettingsP SettingsMsg model

                _ ->
                    ( model, Cmd.none )


step : (m -> PageModel) -> (msg -> Msg) -> Model -> ( m, Cmd msg, Out ) -> ( Model, Cmd Msg )
step toPage toMsg model ( m, c, o ) =
    let
        ( model2, outCmd ) =
            handle o { model | page = toPage m }
    in
    ( model2, Cmd.batch [ Cmd.map toMsg c, outCmd ] )


handle : Out -> Model -> ( Model, Cmd Msg )
handle o model =
    case o of
        Quiet ->
            ( model, Cmd.none )

        Toast tone title detail ->
            toast tone title detail model

        Go path ->
            -- Something changed enough (an app deleted) that cached pages
            -- may be wrong; start fresh.
            ( { model | cache = Dict.empty }, Nav.pushUrl model.key path )

        Copy content label ->
            toast Good (label ++ " copied") Nothing model
                |> Tuple.mapSecond (\c -> Cmd.batch [ c, out (E.object [ ( "kind", E.string "copy" ), ( "text", E.string content ) ]) ])

        Failed Api.Unauthorized ->
            ( model, Nav.load "/login" )

        Failed e ->
            toast Bad (Api.errorText e) Nothing model

        Batch outs ->
            List.foldl
                (\o2 ( m, c ) ->
                    let
                        ( m2, c2 ) =
                            handle o2 m
                    in
                    ( m2, Cmd.batch [ c, c2 ] )
                )
                ( model, Cmd.none )
                outs


toast : Tone -> String -> Maybe String -> Model -> ( Model, Cmd Msg )
toast tone title detail model =
    let
        id =
            model.toastSeq + 1
    in
    ( { model | toast = Just { id = id, tone = tone, title = title, detail = detail }, toastSeq = id }
    , Process.sleep
        (if tone == Bad then
            7000

         else
            3500
        )
        |> Task.perform (\_ -> DismissToast id)
    )


navigate : Route -> Model -> ( Model, Cmd Msg )
navigate route model =
    case ( route, model.page ) of
        ( Route.App name tab, AppP p ) ->
            if p.name == name then
                -- Same app, another tab: no reload, no jump to the top.
                let
                    ( p2, c ) =
                        Pages.App.setTab tab p
                in
                ( { model | route = route, page = AppP p2 }, Cmd.map AppMsg c )

            else
                switch route model

        _ ->
            switch route model


switch : Route -> Model -> ( Model, Cmd Msg )
switch route model =
    let
        cache =
            Dict.insert (Route.key model.route) model.page model.cache

        ( page, cmd ) =
            case Dict.get (Route.key route) cache of
                Just cached ->
                    case ( cached, route ) of
                        ( AppP p, Route.App _ tab ) ->
                            let
                                ( p2, c ) =
                                    Pages.App.setTab tab p
                            in
                            ( AppP p2, Cmd.batch [ Cmd.map AppMsg c, refresh (AppP p2) ] )

                        _ ->
                            ( cached, refresh cached )

                Nothing ->
                    open route
    in
    ( { model | route = route, page = page, cache = cache, menuOpen = False }
    , Cmd.batch [ cmd, toTop ]
    )


subscriptions : Model -> Sub Msg
subscriptions model =
    Sub.batch
        [ Browser.Events.onVisibilityChange Visibility
        , Time.every 15000 Now
        , if model.visible then
            case model.page of
                DashboardP m ->
                    Sub.map DashboardMsg (Pages.Dashboard.subscriptions m)

                AppP m ->
                    Sub.map AppMsg (Pages.App.subscriptions m)

                DeployP m ->
                    Sub.map DeployMsg (Pages.Deploy.subscriptions m)

                BackupsP m ->
                    Sub.map BackupsMsg (Pages.Backups.subscriptions m)

                HealthP m ->
                    Sub.map HealthMsg (Pages.Health.subscriptions m)

                SettingsP _ ->
                    Sub.none

                NotFoundP ->
                    Sub.none

          else
            Sub.none
        ]



-- VIEW


type alias NavItem =
    { href : String, label : String, icon : Icon.Icon, index : Int }


navItems : List NavItem
navItems =
    [ { href = "/", label = "Apps", icon = Icon.apps, index = 0 }
    , { href = "/backups", label = "Backups", icon = Icon.backups, index = 1 }
    , { href = "/health", label = "Health", icon = Icon.health, index = 2 }
    , { href = "/settings", label = "Settings", icon = Icon.settings, index = 3 }
    ]


navIndex : Route -> Int
navIndex route =
    case route of
        Route.BackupsPage ->
            1

        Route.Health ->
            2

        Route.SettingsPage ->
            3

        _ ->
            0


pageTitle : Model -> String
pageTitle model =
    let
        name =
            case model.route of
                Route.Dashboard ->
                    "Apps"

                Route.App n _ ->
                    n

                Route.Deploy n _ ->
                    n ++ " deploy"

                Route.BackupsPage ->
                    "Backups"

                Route.Health ->
                    "Health"

                Route.SettingsPage ->
                    "Settings"

                Route.NotFound ->
                    "Not found"
    in
    name ++ " · litehouse"


view : Model -> Browser.Document Msg
view model =
    let
        ctx =
            ctxOf model

        at =
            navIndex model.route
    in
    { title = pageTitle model
    , body =
        [ div [ class "shell" ]
            [ Html.header [ class "topbar" ]
                [ div [ class "topbar-inner" ]
                    [ a [ class "brand", href "/", attribute "aria-label" "litehouse home" ] [ Beacon.mark, span [] [ text "litehouse" ] ]
                    , Html.nav [ class "topnav seg", attribute "aria-label" "Main", Ui.vars [ ( "--n", "4" ), ( "--at", String.fromInt at ) ] ]
                        (span [ class "seg-thumb", attribute "aria-hidden" "true" ] []
                            :: List.map
                                (\item -> a [ href item.href, classList [ ( "on", item.index == at ) ] ] [ text item.label ])
                                navItems
                        )
                    , div [ class "top-actions" ]
                        [ Ui.iconBtn
                            (if model.theme == "dark" then
                                "Light theme"

                             else
                                "Dark theme"
                            )
                            ToggleTheme
                            (if model.theme == "dark" then
                                Icon.sun

                             else
                                Icon.moon
                            )
                        , accountMenu model
                        ]
                    ]
                ]
            , Html.main_ [ class "main" ]
                [ case model.page of
                    DashboardP m ->
                        Html.map DashboardMsg (Pages.Dashboard.view ctx m)

                    AppP m ->
                        Html.map AppMsg (Pages.App.view ctx m)

                    DeployP m ->
                        Html.map DeployMsg (Pages.Deploy.view ctx m)

                    BackupsP m ->
                        Html.map BackupsMsg (Pages.Backups.view ctx m)

                    HealthP m ->
                        Html.map HealthMsg (Pages.Health.view ctx m)

                    SettingsP m ->
                        Html.map SettingsMsg (Pages.Settings.view ctx m)

                    NotFoundP ->
                        div [ class "page" ]
                            [ Ui.pageHead { back = Just ( "/", "Apps" ), title = [ text "Not found" ], meta = [ text "That page doesn't exist." ], actions = [] } ]
                ]
            , Html.nav [ class "tabbar", attribute "aria-label" "Main", Ui.vars [ ( "--at", String.fromInt at ) ] ]
                (span [ class "tabbar-thumb", attribute "aria-hidden" "true" ] []
                    :: List.map
                        (\item ->
                            a [ href item.href, class "tab", classList [ ( "on", item.index == at ) ] ]
                                [ Icon.viewSized 22 item.icon, span [] [ text item.label ] ]
                        )
                        navItems
                )
            , case model.toast of
                Just t ->
                    button
                        [ class "toast"
                        , classList [ ( "bad", t.tone == Bad ) ]
                        , type_ "button"
                        , onClick (DismissToast t.id)
                        , attribute "role" "status"
                        , Html.Attributes.id ("toast-" ++ String.fromInt t.id)
                        ]
                        [ Icon.viewSized 18
                            (if t.tone == Bad then
                                Icon.xCircle

                             else
                                Icon.checkCircle
                            )
                        , div []
                            [ strong [] [ text t.title ]
                            , case t.detail of
                                Just d ->
                                    p [] [ text d ]

                                Nothing ->
                                    Ui.none
                            ]
                        ]

                Nothing ->
                    Ui.none
            ]
        ]
    }


accountMenu : Model -> Html Msg
accountMenu model =
    let
        name =
            model.me |> Maybe.andThen .user |> Maybe.map .username

        initial =
            name |> Maybe.map (String.left 1 >> String.toUpper) |> Maybe.withDefault "·"
    in
    div [ class "account" ]
        [ button
            [ class "avatar"
            , type_ "button"
            , onClick ToggleMenu
            , attribute "aria-label" "Account"
            , attribute "aria-expanded"
                (if model.menuOpen then
                    "true"

                 else
                    "false"
                )
            ]
            [ case name of
                Just _ ->
                    text initial

                Nothing ->
                    Icon.viewSized 17 Icon.user
            ]
        , Ui.viewIf model.menuOpen (div [ class "scrim", onClick ToggleMenu ] [])
        , Ui.viewIf model.menuOpen
            (div [ class "menu" ]
                [ p [ class "menu-who" ]
                    [ span [ class "eyebrow" ] [ text "Signed in as" ]
                    , strong []
                        [ text
                            (case ( name, Maybe.map .via model.me ) of
                                ( Just n, _ ) ->
                                    n

                                _ ->
                                    "the admin token"
                            )
                        ]
                    ]
                , a [ class "menu-item", href "/settings" ] [ Icon.viewSized 16 Icon.settings, text "Settings" ]
                , form [ method "post", action "/logout" ]
                    [ button [ class "menu-item", type_ "submit" ] [ Icon.viewSized 16 Icon.logOut, text "Sign out" ] ]
                ]
            )
        ]
