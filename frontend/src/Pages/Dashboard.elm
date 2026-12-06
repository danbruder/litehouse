module Pages.Dashboard exposing (Model, Msg, init, refresh, subscriptions, update, view)

{-| `/`: how the server is doing at a glance, then every app.
-}

import Api exposing (AppSummary)
import Beacon
import Format
import Html exposing (Html, a, div, h1, input, li, p, span, strong, text, ul)
import Html.Attributes exposing (attribute, class, classList, href, placeholder, type_, value)
import Html.Events exposing (onInput)
import Icon
import Page exposing (Ctx, Out(..), Remote(..), Tone(..))
import Process
import Resources
import Route
import Set exposing (Set)
import Task
import Time
import Ui


type alias Model =
    { apps : Remote (List AppSummary)
    , status : Remote Api.BackupStatus
    , health : Remote Api.ServerHealth
    , metrics : Remote (List Api.MetricSample)
    , filter : String
    , hover : Resources.Hover
    , busy : Set String
    , armed : Maybe String
    }


type Action
    = Start
    | Stop
    | Restart


type Msg
    = GotApps (Result Api.Error (List AppSummary))
    | GotStatus (Result Api.Error Api.BackupStatus)
    | GotHealth (Result Api.Error Api.ServerHealth)
    | GotMetrics (Result Api.Error (List Api.MetricSample))
    | TickFast
    | TickSlow
    | TickHealth
    | Filter String
    | Hover Resources.Hover
    | Arm (Maybe String)
    | Disarm String
    | Do Action String
    | Done Action String (Result Api.Error ())
    | Retry


init : ( Model, Cmd Msg )
init =
    let
        m =
            { apps = Loading
            , status = Loading
            , health = Loading
            , metrics = Loading
            , filter = ""
            , hover = Nothing
            , busy = Set.empty
            , armed = Nothing
            }
    in
    ( m, refresh m )


refresh : Model -> Cmd Msg
refresh _ =
    Cmd.batch
        [ Api.appsSummary GotApps
        , Api.backupStatus GotStatus
        , Api.serverHealth GotHealth
        , Api.serverMetrics GotMetrics
        ]


subscriptions : Model -> Sub Msg
subscriptions _ =
    Sub.batch
        [ Time.every 5000 (\_ -> TickFast)
        , Time.every 30000 (\_ -> TickSlow)
        , Time.every 60000 (\_ -> TickHealth)
        ]


update : Ctx -> Msg -> Model -> ( Model, Cmd Msg, Out )
update _ msg model =
    case msg of
        GotApps r ->
            let
                ( apps, out ) =
                    Page.loaded model.apps r
            in
            ( { model | apps = apps }, Cmd.none, out )

        GotStatus r ->
            let
                ( v, out ) =
                    Page.loaded model.status r
            in
            ( { model | status = v }, Cmd.none, out )

        GotHealth r ->
            let
                ( v, out ) =
                    Page.loaded model.health r
            in
            ( { model | health = v }, Cmd.none, out )

        GotMetrics r ->
            let
                ( v, out ) =
                    Page.loaded model.metrics r
            in
            ( { model | metrics = v }, Cmd.none, out )

        TickFast ->
            ( model, Api.appsSummary GotApps, Quiet )

        TickSlow ->
            ( model, Cmd.batch [ Api.backupStatus GotStatus, Api.serverMetrics GotMetrics ], Quiet )

        TickHealth ->
            ( model, Api.serverHealth GotHealth, Quiet )

        Retry ->
            ( { model | apps = Loading }, Api.appsSummary GotApps, Quiet )

        Filter s ->
            ( { model | filter = s }, Cmd.none, Quiet )

        Hover h ->
            ( { model | hover = h }, Cmd.none, Quiet )

        Arm a ->
            ( { model | armed = a }
            , case a of
                Just k ->
                    Process.sleep 4000 |> Task.perform (\_ -> Disarm k)

                Nothing ->
                    Cmd.none
            , Quiet
            )

        Disarm k ->
            ( if model.armed == Just k then
                { model | armed = Nothing }

              else
                model
            , Cmd.none
            , Quiet
            )

        Do action name ->
            ( { model | busy = Set.insert name model.busy, armed = Nothing }
            , (case action of
                Start ->
                    Api.startApp

                Stop ->
                    Api.stopApp

                Restart ->
                    Api.restartApp
              )
                name
                (Done action name)
            , Quiet
            )

        Done action name r ->
            let
                m =
                    { model | busy = Set.remove name model.busy }
            in
            case r of
                Ok () ->
                    ( m, Api.appsSummary GotApps, Toast Good (name ++ " " ++ past action) Nothing )

                Err e ->
                    ( m, Api.appsSummary GotApps, Page.fail ("Couldn't " ++ verb action ++ " " ++ name) e )


past : Action -> String
past a =
    case a of
        Start ->
            "started"

        Stop ->
            "stopped"

        Restart ->
            "restarted"


verb : Action -> String
verb a =
    case a of
        Start ->
            "start"

        Stop ->
            "stop"

        Restart ->
            "restart"



-- VIEW


view : Ctx -> Model -> Html Msg
view ctx model =
    div [ class "page" ]
        [ hero ctx model
        , pulse ctx model
        , downBanner model
        , appsSection ctx model
        , Ui.section { title = "Server · 24h", action = Nothing, flush = True }
            [ case model.metrics of
                Broken e ->
                    div [ class "pad" ] [ Ui.errorNote "server metrics" e Nothing ]

                _ ->
                    Resources.view
                        { ctx = ctx
                        , id = "server"
                        , samples = Maybe.withDefault [] (Page.toMaybe model.metrics)
                        , diskLabel = "Disk"
                        , hover = model.hover
                        , onHover = Hover
                        }
            ]
        ]


isDown : AppSummary -> Bool
isDown a =
    a.state == "failed" || a.state == "crashed"


hero : Ctx -> Model -> Html Msg
hero _ model =
    let
        ( tone, headline, sub ) =
            case model.apps of
                Got apps ->
                    let
                        running =
                            List.length (List.filter (\a -> a.state == "running") apps)

                        down =
                            List.length (List.filter isDown apps)

                        stopped =
                            List.length apps - running - down

                        parts =
                            List.filterMap identity
                                [ Just (String.fromInt running ++ " running")
                                , if stopped > 0 then
                                    Just (String.fromInt stopped ++ " stopped")

                                  else
                                    Nothing
                                , if down > 0 then
                                    Just (String.fromInt down ++ " down")

                                  else
                                    Nothing
                                ]
                    in
                    if List.isEmpty apps then
                        ( "idle", "Ready for your first app", "Create one with lh create, then git push." )

                    else if down > 0 then
                        ( "bad"
                        , Format.plural down "app is down" "apps are down"
                        , String.join " · " parts
                        )

                    else if running == List.length apps then
                        ( "good"
                        , if running == 1 then
                            "Your app is running"

                          else
                            "All " ++ String.fromInt running ++ " apps running"
                        , "Everything is lit."
                        )

                    else
                        ( "good", String.join " · " parts, Format.plural (List.length apps) "app" "apps" ++ " on this server" )

                Loading ->
                    ( "idle", "Checking on your apps…", "" )

                Broken _ ->
                    ( "bad", "Can't reach the server", "Pull to retry, or check your connection." )
    in
    div [ class ("hero " ++ tone) ]
        [ Beacon.view tone
        , div [ class "hero-text" ]
            [ p [ class "eyebrow" ] [ text "litehouse" ]
            , h1 [ class "hero-title" ] [ text headline ]
            , Ui.viewIf (sub /= "") (p [ class "hero-sub" ] [ text sub ])
            ]
        ]


{-| Health and backups as two tappable tiles under the hero.
-}
pulse : Ctx -> Model -> Html Msg
pulse ctx model =
    div [ class "pulse" ]
        [ case model.health of
            Got h ->
                let
                    attention =
                        List.filter (\c -> c.status == Api.Fail || c.status == Api.Warn) h.checks

                    overall =
                        if h.summary.fail > 0 then
                            Api.Fail

                        else if h.summary.warn > 0 then
                            Api.Warn

                        else if h.summary.unknown > 0 then
                            Api.Unknown

                        else
                            Api.Ok_
                in
                tile 0
                    "/health"
                    (Ui.statusIcon 22 overall)
                    "Health"
                    (if List.isEmpty attention then
                        String.fromInt h.summary.ok ++ " of " ++ String.fromInt (h.summary.ok + h.summary.unknown) ++ " checks pass"

                     else
                        Format.plural (List.length attention) "thing needs" "things need" ++ " attention"
                    )
                    (if List.isEmpty attention then
                        if h.summary.unknown > 0 then
                            String.fromInt h.summary.unknown ++ " not checked yet"

                        else
                            "Firewall, access, updates"

                     else
                        String.join " · " (List.map .title (List.take 2 attention))
                    )

            _ ->
                tile 0 "/health" (Ui.statusIcon 22 Api.Unknown) "Health" "Checking…" ""
        , case model.status of
            Got s ->
                let
                    failed =
                        Maybe.withDefault [] (Maybe.map .failed s.lastReport)

                    staleDays =
                        s.lastDate
                            |> Maybe.andThen (\d -> Format.parseTime (d ++ "T00:00:00Z"))
                            |> Maybe.map (\t -> (Time.posixToMillis ctx.now - t) // 86400000)
                in
                case s.lastReport of
                    Just r ->
                        tile 1
                            "/backups"
                            (Ui.statusIcon 22
                                (if not (List.isEmpty failed) then
                                    Api.Fail

                                 else if Maybe.withDefault 0 staleDays >= 2 then
                                    Api.Warn

                                 else
                                    Api.Ok_
                                )
                            )
                            "Backups"
                            (if List.isEmpty failed then
                                Format.plural (List.length r.succeeded) "app" "apps" ++ " backed up"

                             else
                                String.fromInt (List.length failed) ++ " failed"
                            )
                            (Format.relative ctx.now r.ranAt
                                ++ (case staleDays of
                                        Just d ->
                                            if d >= 2 then
                                                " · last clean day " ++ String.fromInt d ++ "d ago"

                                            else
                                                ""

                                        Nothing ->
                                            ""
                                   )
                            )

                    Nothing ->
                        tile 1 "/backups" (Ui.statusIcon 22 Api.Unknown) "Backups" "None yet" "Set up S3 in Settings"

            _ ->
                tile 1 "/backups" (Ui.statusIcon 22 Api.Unknown) "Backups" "Checking…" ""
        ]


tile : Int -> String -> Html Msg -> String -> String -> String -> Html Msg
tile i to icon label headline sub =
    a [ class "pulse-tile", href to, Ui.stagger i ]
        [ div [ class "pulse-top" ] [ icon, span [ class "eyebrow" ] [ text label ], span [ class "pulse-go" ] [ Icon.viewSized 16 Icon.chevronRight ] ]
        , strong [ class "pulse-headline" ] [ text headline ]
        , Ui.viewIf (sub /= "") (span [ class "pulse-sub" ] [ text sub ])
        ]


downBanner : Model -> Html Msg
downBanner model =
    case model.apps of
        Got apps ->
            case List.filter isDown apps of
                [] ->
                    Ui.none

                down ->
                    div [ class "banner bad", attribute "role" "alert" ]
                        [ Icon.view Icon.alert
                        , p []
                            (List.intersperse (text ", ") (List.map (\a -> Html.a [ href (appHref a.name), class "strong" ] [ text a.name ]) down)
                                ++ [ text
                                        (if List.length down == 1 then
                                            " is down. Open it for logs and deploys."

                                         else
                                            " are down. Open one for logs and deploys."
                                        )
                                   ]
                            )
                        ]

        _ ->
            Ui.none


appHref : String -> String
appHref name =
    Route.appTabHref name Route.Overview


appsSection : Ctx -> Model -> Html Msg
appsSection ctx model =
    case model.apps of
        Loading ->
            Ui.section { title = "Apps", action = Nothing, flush = True } [ Ui.skeletonRows 3 ]

        Broken e ->
            Ui.section { title = "Apps", action = Nothing, flush = False } [ Ui.errorNote "apps" e (Just Retry) ]

        Got [] ->
            Ui.section { title = "Getting started", action = Nothing, flush = False }
                [ p [] [ text "No apps yet." ]
                , Ui.hint [ text "Run ", Html.code [] [ text "lh create <app> --repo owner/name" ], text ", then ", Html.code [] [ text "git push" ], text " to deploy." ]
                ]

        Got apps ->
            let
                needle =
                    String.toLower (String.trim model.filter)

                visible =
                    if needle == "" then
                        apps

                    else
                        List.filter (\a -> String.contains needle (String.toLower a.name) || String.contains needle a.state) apps
            in
            Ui.section
                { title = Format.plural (List.length apps) "app" "apps"
                , action =
                    if List.length apps > 4 then
                        Just
                            (Html.label [ class "filter" ]
                                [ Icon.viewSized 15 Icon.search
                                , input [ type_ "search", placeholder "Filter", attribute "aria-label" "Filter apps", value model.filter, onInput Filter ] []
                                ]
                            )

                    else
                        Nothing
                , flush = True
                }
                [ if List.isEmpty visible then
                    Ui.empty ("No apps match “" ++ model.filter ++ "”.")

                  else
                    ul [ class "rows" ] (List.indexedMap (appRow ctx model) visible)
                ]


appRow : Ctx -> Model -> Int -> AppSummary -> Html Msg
appRow ctx model i app =
    let
        busy =
            Set.member app.name model.busy

        running =
            app.state == "running"
    in
    li [ class "row app-row", classList [ ( "is-busy", busy ) ], Ui.stagger i ]
        [ a [ class "row-main", href (appHref app.name) ]
            [ Ui.statusDot app.state
            , div [ class "grow" ]
                [ div [ class "row-title" ]
                    [ span [ class "name" ] [ text app.name ]
                    , Ui.viewIf (not running) (span [ class ("state-word " ++ Ui.statusTone app.state) ] [ text app.state ])
                    ]
                , div [ class "row-sub" ]
                    [ span [ class "wide-only" ] [ text (Format.host app.url), text " · " ]
                    , case app.lastDeployStatus of
                        Just status ->
                            span []
                                [ if status == "succeeded" then
                                    text "deployed "

                                  else
                                    span [ class ("state-word " ++ Ui.statusTone status) ] [ text (String.replace "_" " " status ++ " ") ]
                                , case app.lastDeploySha of
                                    Just sha ->
                                        span [ class "mono" ] [ text (Format.shortSha sha ++ " ") ]

                                    Nothing ->
                                        Ui.none
                                , case app.lastDeployAt of
                                    Just t ->
                                        Ui.time ctx t

                                    Nothing ->
                                        Ui.none
                                ]

                        Nothing ->
                            text "never deployed"
                    ]
                ]
            ]
        , div [ class "row-actions wide-only" ]
            [ if running then
                Ui.confirm
                    { armed = model.armed
                    , key = "stop:" ++ app.name
                    , arm = Arm
                    , onConfirm = Do Stop app.name
                    , label = [ Icon.viewSized 14 Icon.stop, text "Stop" ]
                    , confirmLabel = "Stop " ++ app.name ++ "?"
                    , kind = "ghost sm"
                    , disabled = busy
                    , ariaLabel = Nothing
                    }

              else
                Ui.btn "ghost sm" { onPress = Do Start app.name, busy = False, disabled = busy } [ Icon.viewSized 14 Icon.play, text "Start" ]
            , Ui.btn "ghost sm" { onPress = Do Restart app.name, busy = False, disabled = busy } [ span [ classList [ ( "spin", busy ) ] ] [ Icon.viewSized 14 Icon.restart ], text "Restart" ]
            ]
        , Ui.iconLink ("Open " ++ Format.host app.url) app.url Icon.external
        ]


