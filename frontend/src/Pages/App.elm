module Pages.App exposing (Model, Msg, init, refresh, setTab, subscriptions, update, view)

{-| `/apps/:name`: one app, tabbed (`?tab=overview|deploys|logs|backups|settings`)
so a phone never scrolls through everything at once.
-}

import Api exposing (AppBackup, AppDetail, Deploy, EnvVar)
import Format
import Html exposing (Html, a, button, code, div, form, input, li, p, span, strong, text, ul)
import Html.Attributes exposing (attribute, autocomplete, class, classList, disabled, href, placeholder, rel, spellcheck, target, type_, value)
import Html.Events exposing (onClick, onInput, onSubmit)
import Icon
import Logs
import Page exposing (Ctx, Out(..), Remote(..), Tone(..))
import Process
import Resources
import Route exposing (AppTab(..))
import Set exposing (Set)
import Task
import Time
import Ui


type Action
    = Start
    | Stop
    | Restart
    | Redeploy


type alias Model =
    { name : String
    , tab : AppTab
    , app : Remote AppDetail
    , deploys : Remote (List Deploy)
    , metrics : Remote (List Api.MetricSample)
    , hover : Resources.Hover
    , logs : Maybe Logs.Model
    , backups : Remote (List AppBackup)
    , backupsAsked : Bool
    , chosen : Maybe String
    , rollingBack : Bool
    , env : Remote (List EnvVar)
    , revealed : Set String
    , adding : Bool
    , newKey : String
    , newValue : String
    , savingEnv : Bool
    , domains : Remote (List String)
    , newDomain : String
    , savingDomain : Bool
    , healthPath : Remote (Maybe String)
    , draftPath : String
    , savingPath : Bool
    , typed : String
    , deleting : Bool
    , busy : Maybe Action
    , armed : Maybe String
    }


type Msg
    = GotApp (Result Api.Error AppDetail)
    | GotDeploys (Result Api.Error (List Deploy))
    | GotMetrics (Result Api.Error (List Api.MetricSample))
    | GotBackups (Result Api.Error (List AppBackup))
    | GotEnv (Result Api.Error (List EnvVar))
    | GotDomains (Result Api.Error (List String))
    | GotHealthPath (Result Api.Error (Maybe String))
    | Tick
    | TickSlow
    | Hover Resources.Hover
    | LogsMsg Logs.Msg
    | Arm (Maybe String)
    | Disarm String
    | Do Action
    | Done Action (Result Api.Error ())
    | Redeployed (Result Api.Error Api.DeployResult)
      -- backups
    | Choose (Maybe String)
    | RollBack String
    | RolledBack (Result Api.Error Api.RollbackReport)
    | RetryBackups
      -- env
    | ToggleReveal String
    | StartAdding Bool
    | NewKey String
    | NewValue String
    | SaveEnv
    | EnvSaved String (Result Api.Error ())
    | DeleteEnv String
    | EnvDeleted String (Result Api.Error ())
      -- domains
    | NewDomain String
    | AddDomain
    | DomainAdded String (Result Api.Error ())
    | RemoveDomain String
    | DomainRemoved String (Result Api.Error ())
      -- health check
    | DraftPath String
    | SavePath
    | PathSaved String (Result Api.Error ())
    | ClearPath
    | PathCleared (Result Api.Error ())
      -- delete
    | Typed String
    | DeleteApp
    | AppDeleted (Result Api.Error ())
    | Retry


init : String -> AppTab -> ( Model, Cmd Msg )
init name tab =
    let
        m =
            { name = name
            , tab = Overview
            , app = Loading
            , deploys = Loading
            , metrics = Loading
            , hover = Nothing
            , logs = Nothing
            , backups = Loading
            , backupsAsked = False
            , chosen = Nothing
            , rollingBack = False
            , env = Loading
            , revealed = Set.empty
            , adding = False
            , newKey = ""
            , newValue = ""
            , savingEnv = False
            , domains = Loading
            , newDomain = ""
            , savingDomain = False
            , healthPath = Loading
            , draftPath = ""
            , savingPath = False
            , typed = ""
            , deleting = False
            , busy = Nothing
            , armed = Nothing
            }

        ( m2, tabCmd ) =
            setTab tab m
    in
    ( m2
    , Cmd.batch
        [ Api.appDetail name GotApp
        , Api.deploys name 20 GotDeploys
        , Api.appMetrics name GotMetrics
        , Api.envVars name GotEnv
        , Api.domains name GotDomains
        , Api.healthCheck name GotHealthPath
        , tabCmd
        ]
    )


{-| Switch tabs, loading what the new tab needs the first time it's shown.
-}
setTab : AppTab -> Model -> ( Model, Cmd Msg )
setTab tab model =
    let
        m =
            { model | tab = tab, armed = Nothing }
    in
    case tab of
        Logs ->
            case m.logs of
                Nothing ->
                    let
                        ( l, c ) =
                            Logs.init m.name
                    in
                    ( { m | logs = Just l }, Cmd.map LogsMsg c )

                Just _ ->
                    ( m, Cmd.none )

        Backups ->
            if m.backupsAsked then
                ( m, Cmd.none )

            else
                ( { m | backupsAsked = True }, Api.appBackups m.name GotBackups )

        _ ->
            ( m, Cmd.none )


refresh : Model -> Cmd Msg
refresh model =
    Cmd.batch
        [ Api.appDetail model.name GotApp
        , Api.deploys model.name 20 GotDeploys
        , Api.appMetrics model.name GotMetrics
        , if model.tab == Settings then
            Cmd.batch [ Api.envVars model.name GotEnv, Api.domains model.name GotDomains, Api.healthCheck model.name GotHealthPath ]

          else
            Cmd.none
        , if model.tab == Backups then
            Api.appBackups model.name GotBackups

          else
            Cmd.none
        ]


subscriptions : Model -> Sub Msg
subscriptions model =
    Sub.batch
        [ Time.every 5000 (\_ -> Tick)
        , Time.every 30000 (\_ -> TickSlow)
        , case ( model.tab, model.logs ) of
            ( Logs, Just l ) ->
                Sub.map LogsMsg (Logs.subscriptions l)

            _ ->
                Sub.none
        ]


loaded : Remote a -> Result Api.Error a -> (Remote a -> Model) -> ( Model, Cmd Msg, Out )
loaded old r set =
    let
        ( v, out ) =
            Page.loaded old r
    in
    ( set v, Cmd.none, out )


update : Ctx -> Msg -> Model -> ( Model, Cmd Msg, Out )
update _ msg model =
    case msg of
        GotApp r ->
            loaded model.app r (\v -> { model | app = v })

        GotDeploys r ->
            loaded model.deploys r (\v -> { model | deploys = v })

        GotMetrics r ->
            loaded model.metrics r (\v -> { model | metrics = v })

        GotBackups r ->
            ( { model | backups = Page.fromResult r }, Cmd.none, unauthorized r )

        GotEnv r ->
            loaded model.env r (\v -> { model | env = v })

        GotDomains r ->
            loaded model.domains r (\v -> { model | domains = v })

        GotHealthPath r ->
            loaded model.healthPath r (\v -> { model | healthPath = v })

        Tick ->
            ( model, Cmd.batch [ Api.appDetail model.name GotApp, Api.deploys model.name 20 GotDeploys ], Quiet )

        TickSlow ->
            ( model, Api.appMetrics model.name GotMetrics, Quiet )

        Retry ->
            ( { model | app = Loading }, refresh model, Quiet )

        Hover h ->
            ( { model | hover = h }, Cmd.none, Quiet )

        LogsMsg lm ->
            case model.logs of
                Just l ->
                    let
                        ( l2, c, out ) =
                            Logs.update lm l
                    in
                    ( { model | logs = Just l2 }, Cmd.map LogsMsg c, out )

                Nothing ->
                    ( model, Cmd.none, Quiet )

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

        Do action ->
            let
                m =
                    { model | busy = Just action, armed = Nothing }
            in
            case action of
                Start ->
                    ( m, Api.startApp model.name (Done Start), Quiet )

                Stop ->
                    ( m, Api.stopApp model.name (Done Stop), Quiet )

                Restart ->
                    ( m, Api.restartApp model.name (Done Restart), Quiet )

                Redeploy ->
                    case Page.toMaybe model.app |> Maybe.andThen .image of
                        Just image ->
                            ( m, Cmd.batch [ Api.redeploy model.name image Redeployed, delayedTick ], Quiet )

                        Nothing ->
                            ( model, Cmd.none, Toast Bad "Nothing to redeploy yet" (Just "Push to the app's repo first.") )

        Done action r ->
            let
                m =
                    { model | busy = Nothing }

                again =
                    Cmd.batch [ Api.appDetail model.name GotApp, Api.deploys model.name 20 GotDeploys ]
            in
            case r of
                Ok () ->
                    ( m, again, Toast Good (model.name ++ " " ++ past action) Nothing )

                Err e ->
                    ( m, again, Page.fail ("Couldn't " ++ verb action ++ " " ++ model.name) e )

        Redeployed r ->
            let
                m =
                    { model | busy = Nothing }

                again =
                    Cmd.batch [ Api.appDetail model.name GotApp, Api.deploys model.name 20 GotDeploys ]
            in
            case r of
                Ok res ->
                    if res.status == "succeeded" then
                        ( m, again, Toast Good (model.name ++ " redeployed") Nothing )

                    else
                        ( m, again, Toast Bad "Redeploy failed" (Just (Maybe.withDefault res.status res.error)) )

                Err e ->
                    ( m, again, Page.fail "Redeploy failed" e )

        -- backups
        Choose d ->
            ( { model | chosen = d }, Cmd.none, Quiet )

        RollBack date ->
            ( { model | rollingBack = True }, Api.rollback model.name date RolledBack, Quiet )

        RolledBack r ->
            let
                m =
                    { model | rollingBack = False }
            in
            case r of
                Ok rep ->
                    ( { m | chosen = Nothing }
                    , Cmd.batch [ Api.appBackups model.name GotBackups, Api.appDetail model.name GotApp ]
                    , Toast Good
                        (model.name ++ " rolled back to " ++ rep.restoredDate)
                        (case rep.safetyDate of
                            Just d ->
                                Just ("The data from before is saved as the " ++ d ++ " backup.")

                            Nothing ->
                                if rep.started then
                                    Nothing

                                else
                                    Just "The app is stopped. Start it to use the restored data."
                        )
                    )

                Err e ->
                    ( m, Cmd.none, Page.fail "Rollback failed" e )

        RetryBackups ->
            ( { model | backups = Loading }, Api.appBackups model.name GotBackups, Quiet )

        -- env
        ToggleReveal k ->
            ( { model
                | revealed =
                    if Set.member k model.revealed then
                        Set.remove k model.revealed

                    else
                        Set.insert k model.revealed
              }
            , Cmd.none
            , Quiet
            )

        StartAdding b ->
            ( { model | adding = b, newKey = "", newValue = "" }, Cmd.none, Quiet )

        NewKey s ->
            ( { model | newKey = s }, Cmd.none, Quiet )

        NewValue s ->
            ( { model | newValue = s }, Cmd.none, Quiet )

        SaveEnv ->
            let
                k =
                    String.trim model.newKey
            in
            if k == "" then
                ( model, Cmd.none, Quiet )

            else
                ( { model | savingEnv = True }, Api.setEnv model.name k model.newValue (EnvSaved k), Quiet )

        EnvSaved k r ->
            case r of
                Ok () ->
                    ( { model | savingEnv = False, adding = False, newKey = "", newValue = "" }
                    , Api.envVars model.name GotEnv
                    , Toast Good ("Saved " ++ k) (Just "Applies on the next start, restart or redeploy.")
                    )

                Err e ->
                    ( { model | savingEnv = False }, Cmd.none, Page.fail "Couldn't save variable" e )

        DeleteEnv k ->
            ( { model | armed = Nothing }, Api.deleteEnv model.name k (EnvDeleted k), Quiet )

        EnvDeleted k r ->
            case r of
                Ok () ->
                    ( model, Api.envVars model.name GotEnv, Toast Good ("Deleted " ++ k) Nothing )

                Err e ->
                    ( model, Cmd.none, Page.fail "Couldn't delete variable" e )

        -- domains
        NewDomain s ->
            ( { model | newDomain = s }, Cmd.none, Quiet )

        AddDomain ->
            let
                d =
                    String.trim model.newDomain
            in
            if d == "" then
                ( model, Cmd.none, Quiet )

            else
                ( { model | savingDomain = True }, Api.addDomain model.name d (DomainAdded d), Quiet )

        DomainAdded d r ->
            case r of
                Ok () ->
                    ( { model | savingDomain = False, newDomain = "" }
                    , Cmd.batch [ Api.domains model.name GotDomains, Api.appDetail model.name GotApp ]
                    , Toast Good ("Added " ++ d) (Just "Caddy issues its certificate on the first request.")
                    )

                Err e ->
                    ( { model | savingDomain = False }, Cmd.none, Page.fail "Couldn't add domain" e )

        RemoveDomain d ->
            ( { model | armed = Nothing }, Api.removeDomain model.name d (DomainRemoved d), Quiet )

        DomainRemoved d r ->
            case r of
                Ok () ->
                    ( model, Cmd.batch [ Api.domains model.name GotDomains, Api.appDetail model.name GotApp ], Toast Good ("Removed " ++ d) Nothing )

                Err e ->
                    ( model, Cmd.none, Page.fail "Couldn't remove domain" e )

        -- health check
        DraftPath s ->
            ( { model | draftPath = s }, Cmd.none, Quiet )

        SavePath ->
            let
                p =
                    String.trim model.draftPath
            in
            if p == "" then
                ( model, Cmd.none, Quiet )

            else
                ( { model | savingPath = True }, Api.setHealthCheck model.name p (PathSaved p), Quiet )

        PathSaved p r ->
            case r of
                Ok () ->
                    ( { model | savingPath = False, draftPath = "" }, Api.healthCheck model.name GotHealthPath, Toast Good ("Health check set to " ++ p) Nothing )

                Err e ->
                    ( { model | savingPath = False }, Cmd.none, Page.fail "Couldn't set health check" e )

        ClearPath ->
            ( { model | armed = Nothing }, Api.unsetHealthCheck model.name PathCleared, Quiet )

        PathCleared r ->
            case r of
                Ok () ->
                    ( model, Api.healthCheck model.name GotHealthPath, Toast Good "Health check cleared" Nothing )

                Err e ->
                    ( model, Cmd.none, Page.fail "Couldn't clear health check" e )

        -- delete
        Typed s ->
            ( { model | typed = s }, Cmd.none, Quiet )

        DeleteApp ->
            if model.typed == model.name then
                ( { model | deleting = True }, Api.deleteApp model.name AppDeleted, Quiet )

            else
                ( model, Cmd.none, Quiet )

        AppDeleted r ->
            case r of
                Ok () ->
                    ( { model | deleting = False }, Cmd.none, Batch [ Go "/", Toast Good (model.name ++ " deleted") Nothing ] )

                Err e ->
                    ( { model | deleting = False }, Cmd.none, Page.fail ("Couldn't delete " ++ model.name) e )


{-| A redeploy's request only answers when it's done; refresh once soon so
the deploy shows as in progress meanwhile.
-}
delayedTick : Cmd Msg
delayedTick =
    Process.sleep 1200 |> Task.perform (\_ -> Tick)


unauthorized : Result Api.Error a -> Out
unauthorized r =
    case r of
        Err Api.Unauthorized ->
            Failed Api.Unauthorized

        _ ->
            Quiet


past : Action -> String
past a =
    case a of
        Start ->
            "started"

        Stop ->
            "stopped"

        Restart ->
            "restarted"

        Redeploy ->
            "redeployed"


verb : Action -> String
verb a =
    case a of
        Start ->
            "start"

        Stop ->
            "stop"

        Restart ->
            "restart"

        Redeploy ->
            "redeploy"



-- VIEW


view : Ctx -> Model -> Html Msg
view ctx model =
    let
        backLink =
            Just ( "/", "Apps" )
    in
    case model.app of
        Loading ->
            div [ class "page" ]
                [ Ui.pageHead { back = backLink, title = [ text model.name ], meta = [], actions = [] }
                , Ui.skeleton "48px"
                , Ui.skeleton "220px"
                ]

        Broken e ->
            div [ class "page" ]
                [ Ui.pageHead { back = backLink, title = [ text model.name ], meta = [], actions = [] }
                , Ui.errorNote ("app “" ++ model.name ++ "”") e (Just Retry)
                ]

        Got app ->
            div [ class "page" ]
                [ Ui.pageHead
                    { back = backLink
                    , title = [ text app.name ]
                    , meta =
                        [ Ui.statusChip app.state
                        , a [ class "meta-link", href app.url, target "_blank", rel "noopener noreferrer" ]
                            [ text (Format.host app.url), Icon.viewSized 13 Icon.external ]
                        ]
                    , actions = []
                    }
                , actionBar model app
                , tabBar model
                , div [ class "tab-body", attribute "role" "tabpanel" ]
                    (case model.tab of
                        Overview ->
                            overview ctx model app

                        Deploys ->
                            [ deploysSection ctx model app ]

                        Logs ->
                            [ case model.logs of
                                Just l ->
                                    Html.map LogsMsg (Logs.view l)

                                Nothing ->
                                    Ui.none
                            ]

                        Backups ->
                            [ backupsSection ctx model app ]

                        Settings ->
                            [ envSection model
                            , domainsSection model
                            , healthCheckSection model
                            , dangerZone model
                            ]
                    )
                ]


actionBar : Model -> AppDetail -> Html Msg
actionBar model app =
    let
        busy =
            model.busy /= Nothing

        is a =
            model.busy == Just a
    in
    div [ class "action-bar" ]
        [ Ui.btn "primary" { onPress = Do Restart, busy = False, disabled = busy }
            [ span [ classList [ ( "spin", is Restart ) ] ] [ Icon.viewSized 16 Icon.restart ], text "Restart" ]
        , Ui.btn "outline" { onPress = Do Redeploy, busy = False, disabled = busy || app.image == Nothing }
            [ span [ classList [ ( "lift", is Redeploy ) ] ] [ Icon.viewSized 16 Icon.deploy ]
            , text
                (if is Redeploy then
                    "Deploying…"

                 else
                    "Redeploy"
                )
            ]
        , if app.state == "running" then
            Ui.confirm
                { armed = model.armed
                , key = "stop"
                , arm = Arm
                , onConfirm = Do Stop
                , label = [ Icon.viewSized 16 Icon.stop, text "Stop" ]
                , confirmLabel = "Tap to stop"
                , kind = "outline"
                , disabled = busy
                , ariaLabel = Nothing
                }

          else
            Ui.btn "outline" { onPress = Do Start, busy = is Start, disabled = busy } [ Icon.viewSized 16 Icon.play, text "Start" ]
        ]


tabBar : Model -> Html Msg
tabBar model =
    let
        deploying =
            case model.deploys of
                Got (d :: _) ->
                    d.status == "in_progress"

                _ ->
                    False

        index =
            Route.tabs
                |> List.indexedMap (\i ( t, _, _ ) -> ( i, t ))
                |> List.filter (\( _, t ) -> t == model.tab)
                |> List.head
                |> Maybe.map Tuple.first
                |> Maybe.withDefault 0
    in
    Html.nav [ class "seg tabs", attribute "role" "tablist", Ui.vars [ ( "--n", String.fromInt (List.length Route.tabs) ), ( "--at", String.fromInt index ) ] ]
        (span [ class "seg-thumb", attribute "aria-hidden" "true" ] []
            :: List.map
                (\( tab, _, label ) ->
                    a
                        [ href (Route.appTabHref model.name tab)
                        , classList [ ( "on", tab == model.tab ) ]
                        , attribute "role" "tab"
                        , attribute "aria-selected"
                            (if tab == model.tab then
                                "true"

                             else
                                "false"
                            )
                        ]
                        [ text label
                        , Ui.viewIf (tab == Deploys && deploying) (span [ class "dot busy" ] [])
                        ]
                )
                Route.tabs
        )



-- OVERVIEW


overview : Ctx -> Model -> AppDetail -> List (Html Msg)
overview ctx model app =
    [ Ui.section { title = "Latest deploy", action = Nothing, flush = True }
        [ case model.deploys of
            Loading ->
                Ui.skeletonRows 1

            Broken e ->
                div [ class "pad" ] [ Ui.errorNote "deploys" e Nothing ]

            Got [] ->
                Ui.empty "No deploys yet. Push to the repo to deploy."

            Got (d :: _) ->
                ul [ class "rows" ] [ deployRow ctx app False 0 d ]
        ]
    , Ui.section { title = "Details", action = Nothing, flush = False }
        [ Ui.facts
            (List.filterMap identity
                [ Just
                    (Ui.fact "URL"
                        [ span [ class "fact-line" ]
                            [ a [ href app.url, target "_blank", rel "noopener noreferrer", class "break" ] [ text (Format.host app.url) ]
                            ]
                        ]
                    )
                , if List.isEmpty app.customDomains then
                    Nothing

                  else
                    Just
                        (Ui.fact "Domains"
                            (List.map (\d -> a [ href ("https://" ++ d), target "_blank", rel "noopener noreferrer", class "break block" ] [ text d ]) app.customDomains)
                        )
                , app.repo
                    |> Maybe.map (\r -> Ui.fact "Repo" [ a [ href ("https://github.com/" ++ r), target "_blank", rel "noopener noreferrer" ] [ text r ] ])
                , app.image
                    |> Maybe.map (\i -> Ui.fact "Image" [ code [ class "break" ] [ text i ] ])
                , app.port_
                    |> Maybe.map (\p -> Ui.fact "Port" [ text (String.fromInt p) ])
                ]
            )
        ]
    , Ui.section { title = "Resources · 24h", action = Nothing, flush = True }
        [ case model.metrics of
            Broken e ->
                div [ class "pad" ] [ Ui.errorNote "metrics" e Nothing ]

            _ ->
                Resources.view
                    { ctx = ctx
                    , id = "app"
                    , samples = Maybe.withDefault [] (Page.toMaybe model.metrics)
                    , diskLabel = "Data"
                    , hover = model.hover
                    , onHover = Hover
                    }
        ]
    ]


deployHref : String -> Deploy -> String
deployHref name d =
    Route.appTabHref name Overview ++ "/deploys/" ++ d.id


deployRow : Ctx -> AppDetail -> Bool -> Int -> Deploy -> Html Msg
deployRow ctx app live i d =
    li [ class "row", Ui.stagger i ]
        [ a [ class "row-main", href (deployHref app.name d) ]
            [ div [ class "grow" ]
                [ div [ class "row-title" ]
                    [ Ui.statusChip d.status
                    , Ui.viewIf live (Ui.chip "outline" "live")
                    , span [ class "row-meta" ]
                        [ case d.gitSha of
                            Just sha ->
                                span [ class "mono" ] [ text (Format.shortSha sha ++ " · ") ]

                            Nothing ->
                                Ui.none
                        , Ui.time ctx d.createdAt
                        ]
                    ]
                , div [ class "row-sub mono ellipsis" ] [ text d.image ]
                , case d.error of
                    Just err ->
                        p [ class "row-error" ] [ text err ]

                    Nothing ->
                        Ui.none
                ]
            , span [ class "chev" ] [ Icon.viewSized 16 Icon.chevronRight ]
            ]
        ]


deploysSection : Ctx -> Model -> AppDetail -> Html Msg
deploysSection ctx model app =
    case model.deploys of
        Loading ->
            Ui.section { title = "Deploys", action = Nothing, flush = True } [ Ui.skeletonRows 4 ]

        Broken e ->
            Ui.section { title = "Deploys", action = Nothing, flush = False } [ Ui.errorNote "deploys" e Nothing ]

        Got [] ->
            Ui.section { title = "Deploys", action = Nothing, flush = True } [ Ui.empty "No deploys yet." ]

        Got ds ->
            let
                -- A failed deploy leaves the previous container serving, so
                -- the live one is the newest that succeeded.
                liveId =
                    ds |> List.filter (\d -> d.status == "succeeded") |> List.head |> Maybe.map .id
            in
            Ui.section { title = "Last " ++ Format.plural (List.length ds) "deploy" "deploys", action = Nothing, flush = True }
                [ ul [ class "rows" ] (List.indexedMap (\i d -> deployRow ctx app (Just d.id == liveId) i d) ds) ]



-- BACKUPS


backupsSection : Ctx -> Model -> AppDetail -> Html Msg
backupsSection ctx model app =
    let
        today =
            Format.todayUtc ctx.now
    in
    Ui.section { title = "Backups", action = Nothing, flush = True }
        [ case model.backups of
            Loading ->
                Ui.skeletonRows 3

            Broken e ->
                div [ class "pad" ]
                    [ Ui.errorNote "backups" e (Just RetryBackups)
                    , Ui.viewIf (String.contains "S3" (Api.errorText e))
                        (Ui.hint [ text "Set up S3 on the ", a [ href "/settings" ] [ text "Settings" ], text " page to start daily backups." ])
                    ]

            Got [] ->
                Ui.empty "No backups yet. The first one runs within a day of the app's first deploy."

            Got bs ->
                ul [ class "rows" ]
                    (List.indexedMap
                        (\i b ->
                            let
                                open =
                                    model.chosen == Just b.date
                            in
                            li [ class "row stacked", classList [ ( "open", open ) ], Ui.stagger i ]
                                [ div [ class "row-main static" ]
                                    [ div [ class "grow" ]
                                        [ div [ class "row-title" ]
                                            [ strong [] [ text (Format.day ctx.now b.date) ]
                                            , Ui.viewIf (b.date == today) (Ui.chip "outline" "today")
                                            , Ui.viewIf (i == 0 && b.date /= today) (Ui.chip "outline" "latest")
                                            ]
                                        , div [ class "row-sub" ]
                                            [ text (Format.bytes b.size)
                                            , case b.lastModified of
                                                Just t ->
                                                    span [] [ text " · taken ", Ui.time ctx t ]

                                                Nothing ->
                                                    Ui.none
                                            ]
                                        ]
                                    , Ui.viewIf (not open)
                                        (Ui.btn "outline sm" { onPress = Choose (Just b.date), busy = False, disabled = model.rollingBack }
                                            [ Icon.viewSized 15 Icon.history, text "Restore" ]
                                        )
                                    ]
                                , Ui.viewIf open (confirmRollback ctx model app b (b.date == today))
                                ]
                        )
                        bs
                    )
        , div [ class "card-foot" ] [ Ui.hint [ text "Snapshots of /data taken daily (UTC) and kept for 14 days." ] ]
        ]


confirmRollback : Ctx -> Model -> AppDetail -> AppBackup -> Bool -> Html Msg
confirmRollback ctx model app b isToday =
    div [ class "confirm-panel" ]
        [ p [ class "strong" ] [ text ("Roll " ++ app.name ++ " back to " ++ Format.day ctx.now b.date ++ "?") ]
        , ul [ class "bullets" ]
            [ li []
                [ text "Everything in "
                , code [] [ text "/data" ]
                , text " is replaced with this backup."
                , Ui.viewIf (not isToday) (text " The current data is saved as today's backup first, so you can roll forward again.")
                ]
            , Ui.viewIf isToday (li [ class "bad-text" ] [ text "This is today's backup, so no copy of the current data is kept." ])
            , li []
                [ text
                    (if app.state == "stopped" then
                        "The app is stopped and stays stopped."

                     else
                        "The app is down for a moment while its data is swapped."
                    )
                ]
            , li [] [ text "Files in ", code [] [ text "/data/blobs" ], text " are left as they are." ]
            ]
        , div [ class "button-row" ]
            [ Ui.btn "danger" { onPress = RollBack b.date, busy = model.rollingBack, disabled = False } [ Icon.viewSized 16 Icon.history, text "Roll back" ]
            , Ui.btn "ghost" { onPress = Choose Nothing, busy = False, disabled = model.rollingBack } [ text "Cancel" ]
            ]
        , Ui.viewIf model.rollingBack (Ui.hint [ text "Downloading the backup and swapping data. This can take a minute; keep this page open." ])
        ]



-- SETTINGS


envSection : Model -> Html Msg
envSection model =
    Ui.section
        { title = "Environment"
        , action =
            if model.adding then
                Nothing

            else
                Just (Ui.btn "ghost sm" { onPress = StartAdding True, busy = False, disabled = False } [ Icon.viewSized 15 Icon.plus, text "Add" ])
        , flush = True
        }
        [ case model.env of
            Loading ->
                Ui.skeletonRows 2

            Broken e ->
                div [ class "pad" ] [ Ui.errorNote "environment" e Nothing ]

            Got [] ->
                Ui.viewIf (not model.adding) (Ui.empty "No environment variables set.")

            Got vars ->
                ul [ class "rows" ]
                    (List.indexedMap
                        (\i e ->
                            let
                                shown =
                                    Set.member e.key model.revealed
                            in
                            li [ class "row env-row", Ui.stagger i ]
                                [ div [ class "grow" ]
                                    [ div [ class "mono env-key break" ] [ text e.key ]
                                    , if shown then
                                        div [ class "mono env-value break reveal" ]
                                            [ if e.value == "" then
                                                span [ class "muted" ] [ text "(empty)" ]

                                              else
                                                text e.value
                                            ]

                                      else
                                        div [ class "mono env-mask", attribute "aria-label" "hidden value" ] [ text "••••••••" ]
                                    ]
                                , button
                                    [ class "icon-btn"
                                    , type_ "button"
                                    , onClick (ToggleReveal e.key)
                                    , attribute "aria-pressed"
                                        (if shown then
                                            "true"

                                         else
                                            "false"
                                        )
                                    , attribute "aria-label"
                                        ((if shown then
                                            "Hide "

                                          else
                                            "Show "
                                         )
                                            ++ e.key
                                        )
                                    ]
                                    [ Icon.view
                                        (if shown then
                                            Icon.eyeOff

                                         else
                                            Icon.eye
                                        )
                                    ]
                                , Ui.confirm
                                    { armed = model.armed
                                    , key = "env:" ++ e.key
                                    , arm = Arm
                                    , onConfirm = DeleteEnv e.key
                                    , label = [ Icon.view Icon.trash ]
                                    , confirmLabel = "Delete"
                                    , kind = "icon"
                                    , disabled = False
                                    , ariaLabel = Just ("Delete " ++ e.key)
                                    }
                                ]
                        )
                        vars
                    )
        , Ui.viewIf model.adding
            (form [ class "inline-form pad", classList [ ( "bordered-top", Page.toMaybe model.env /= Just [] ) ], onSubmit SaveEnv ]
                [ input [ class "mono", type_ "text", placeholder "KEY", autocomplete False, spellcheck False, attribute "autocapitalize" "characters", attribute "required" "", value model.newKey, onInput NewKey, Html.Attributes.autofocus True ] []
                , input [ type_ "password", placeholder "value", autocomplete False, value model.newValue, onInput NewValue ] []
                , div [ class "button-row" ]
                    [ button [ class "btn btn-primary", classList [ ( "busy", model.savingEnv ) ], type_ "submit", disabled (model.savingEnv || String.trim model.newKey == "") ] [ text "Save" ]
                    , Ui.btn "ghost" { onPress = StartAdding False, busy = False, disabled = False } [ text "Cancel" ]
                    ]
                , Ui.hint [ text "Saving an existing key replaces its value. Changes apply on the next start, restart or redeploy." ]
                ]
            )
        ]


domainsSection : Model -> Html Msg
domainsSection model =
    Ui.section { title = "Custom domains", action = Nothing, flush = True }
        [ case model.domains of
            Got ((_ :: _) as ds) ->
                ul [ class "rows" ]
                    (List.indexedMap
                        (\i d ->
                            li [ class "row", Ui.stagger i ]
                                [ a [ class "grow break link-ext", href ("https://" ++ d), target "_blank", rel "noopener noreferrer" ] [ text d, text " ", Icon.viewSized 12 Icon.external ]
                                , Ui.confirm
                                    { armed = model.armed
                                    , key = "domain:" ++ d
                                    , arm = Arm
                                    , onConfirm = RemoveDomain d
                                    , label = [ Icon.view Icon.x ]
                                    , confirmLabel = "Remove"
                                    , kind = "icon"
                                    , disabled = False
                                    , ariaLabel = Just ("Remove " ++ d)
                                    }
                                ]
                        )
                        ds
                    )

            Broken e ->
                div [ class "pad" ] [ Ui.errorNote "domains" e Nothing ]

            _ ->
                Ui.none
        , form [ class "inline-form pad", onSubmit AddDomain ]
            [ input [ type_ "text", attribute "inputmode" "url", placeholder "app.example.com", autocomplete False, spellcheck False, attribute "autocapitalize" "none", value model.newDomain, onInput NewDomain ] []
            , button [ class "btn btn-outline", classList [ ( "busy", model.savingDomain ) ], type_ "submit", disabled (model.savingDomain || String.trim model.newDomain == "") ] [ text "Add domain" ]
            , Ui.hint [ text "Point the domain's DNS at this server first. Caddy issues the certificate on the first request." ]
            ]
        ]


healthCheckSection : Model -> Html Msg
healthCheckSection model =
    let
        current =
            Page.toMaybe model.healthPath |> Maybe.andThen identity
    in
    Ui.section
        { title = "Health check"
        , action =
            current
                |> Maybe.map
                    (\_ ->
                        Ui.confirm
                            { armed = model.armed
                            , key = "clear-path"
                            , arm = Arm
                            , onConfirm = ClearPath
                            , label = [ text "Clear" ]
                            , confirmLabel = "Clear it?"
                            , kind = "ghost sm"
                            , disabled = False
                            , ariaLabel = Nothing
                            }
                    )
        , flush = False
        }
        [ case ( model.healthPath, current ) of
            ( Broken e, _ ) ->
                Ui.errorNote "health check" e Nothing

            ( _, Just path ) ->
                p [ class "lede" ] [ text "Deploys wait for ", code [] [ text path ], text " to answer before traffic moves over." ]

            _ ->
                p [ class "lede muted" ] [ text "None. New containers get traffic without being probed first." ]
        , form [ class "inline-form", onSubmit SavePath ]
            [ input [ class "mono", type_ "text", placeholder "/healthz", autocomplete False, spellcheck False, attribute "autocapitalize" "none", value model.draftPath, onInput DraftPath ] []
            , button [ class "btn btn-outline", classList [ ( "busy", model.savingPath ) ], type_ "submit", disabled (model.savingPath || String.trim model.draftPath == "") ]
                [ text
                    (if current == Nothing then
                        "Set path"

                     else
                        "Replace"
                    )
                ]
            ]
        ]


{-| Typing the name is deliberate: this removes the app record and its
container, and the server refuses while the app is still running.
-}
dangerZone : Model -> Html Msg
dangerZone model =
    Html.section [ class "block" ]
        [ div [ class "block-head" ] [ Html.h2 [] [ text "Delete app" ] ]
        , div [ class "card danger" ]
            [ p [ class "lede muted" ] [ text "Removes the app record, its container and its route. Volumes and S3 backups are left alone. Stop the app first: the server refuses to delete a running one." ]
            , form [ class "inline-form", onSubmit DeleteApp ]
                [ input [ type_ "text", placeholder ("type “" ++ model.name ++ "” to confirm"), autocomplete False, spellcheck False, attribute "autocapitalize" "none", value model.typed, onInput Typed ] []
                , button [ class "btn btn-danger", classList [ ( "busy", model.deleting ) ], type_ "submit", disabled (model.typed /= model.name || model.deleting) ]
                    [ Icon.viewSized 16 Icon.trash, text "Delete app" ]
                ]
            ]
        ]
