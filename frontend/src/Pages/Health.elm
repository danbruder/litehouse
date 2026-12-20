module Pages.Health exposing (Model, Msg, init, refresh, subscriptions, update, view)

{-| `/health`: the server health & security checklist
(`src/server_health.rs`), grouped, with the fix inline for anything that
isn't fine.
-}

import Api exposing (CheckStatus(..), HealthCheck, ServerHealth)
import Format
import Html exposing (Html, a, button, code, div, li, p, span, strong, text, ul)
import Html.Attributes exposing (attribute, class, classList, href, id, type_)
import Html.Events exposing (onClick)
import Icon
import Page exposing (Ctx, Out(..), Remote(..), Tone(..))
import Process
import Set exposing (Set)
import Task
import Time
import Ui


type alias Model =
    { health : Remote ServerHealth
    , checking : Bool
    , open : Set String
    , armed : Maybe String
    , reboot : Reboot
    }


{-| A reboot from this page: asked, then waiting for the server to go away
and come back (polling every few seconds).
-}
type Reboot
    = Idle
    | Asking
    | Waiting { sawDown : Bool }


type Msg
    = GotHealth (Result Api.Error ServerHealth)
    | Tick
    | CheckNow
    | Toggle String
    | CopyFix String
    | Arm (Maybe String)
    | Disarm String
    | Reboot
    | RebootStarted (Result Api.Error ())
    | Poll
    | Polled (Result Api.Error ServerHealth)


init : ( Model, Cmd Msg )
init =
    ( { health = Loading, checking = True, open = Set.empty, armed = Nothing, reboot = Idle }, Api.serverHealth GotHealth )


refresh : Model -> Cmd Msg
refresh _ =
    Api.serverHealth GotHealth


subscriptions : Model -> Sub Msg
subscriptions model =
    case model.reboot of
        Waiting _ ->
            Time.every 4000 (\_ -> Poll)

        _ ->
            Time.every 60000 (\_ -> Tick)


update : Ctx -> Msg -> Model -> ( Model, Cmd Msg, Out )
update _ msg model =
    case msg of
        GotHealth r ->
            let
                ( v, out ) =
                    Page.loaded model.health r
            in
            ( { model | health = v, checking = False }, Cmd.none, out )

        Tick ->
            ( model, Api.serverHealth GotHealth, Quiet )

        CheckNow ->
            ( { model | checking = True }, Api.serverHealth GotHealth, Quiet )

        Toggle k ->
            ( { model
                | open =
                    if Set.member k model.open then
                        Set.remove k model.open

                    else
                        Set.insert k model.open
              }
            , Cmd.none
            , Quiet
            )

        CopyFix cmd ->
            ( model, Cmd.none, Copy cmd "Command" )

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

        Reboot ->
            ( { model | armed = Nothing, reboot = Asking }, Api.rebootServer RebootStarted, Quiet )

        RebootStarted (Ok ()) ->
            ( { model | reboot = Waiting { sawDown = False } }
            , Cmd.none
            , Toast Good "Rebooting the server" (Just "Apps are down for a minute or two. This page shows when it's back.")
            )

        RebootStarted (Err e) ->
            ( { model | reboot = Idle }, Cmd.none, Page.fail "Couldn't reboot" e )

        Poll ->
            ( model, Api.serverHealth Polled, Quiet )

        Polled r ->
            case ( model.reboot, r ) of
                ( Waiting w, Ok h ) ->
                    if w.sawDown then
                        ( { model | reboot = Idle, health = Got h }, Cmd.none, Toast Good "The server is back" Nothing )

                    else
                        ( model, Cmd.none, Quiet )

                ( Waiting _, Err Api.Unauthorized ) ->
                    ( model, Cmd.none, Failed Api.Unauthorized )

                ( Waiting _, Err _ ) ->
                    ( { model | reboot = Waiting { sawDown = True } }, Cmd.none, Quiet )

                _ ->
                    ( model, Cmd.none, Quiet )


overall : Api.HealthSummary -> CheckStatus
overall s =
    if s.fail > 0 then
        Fail

    else if s.warn > 0 then
        Warn

    else if s.unknown > 0 then
        Unknown

    else
        Ok_


needsAttention : HealthCheck -> Bool
needsAttention c =
    c.status == Fail || c.status == Warn


view : Ctx -> Model -> Html Msg
view ctx model =
    let
        meta =
            case model.health of
                Got h ->
                    case List.filterMap identity [ h.hostname, h.os, Maybe.map Format.uptime h.uptimeSecs ] of
                        [] ->
                            "Firewall, access, updates, resources and backups."

                        parts ->
                            String.join " · " parts

                _ ->
                    "Firewall, access, updates, resources and backups."
    in
    div [ class "page" ]
        (Ui.pageHead
            { back = Nothing
            , title = [ text "Health" ]
            , meta = [ text meta ]
            , actions =
                [ Ui.btn "outline sm" { onPress = CheckNow, busy = False, disabled = model.checking }
                    [ span [ classList [ ( "spin", model.checking ) ] ] [ Icon.viewSized 15 Icon.restart ]
                    , text
                        (if model.checking then
                            "Checking…"

                         else
                            "Check now"
                        )
                    ]
                ]
            }
            :: (case model.health of
                    Loading ->
                        [ Ui.skeleton "120px", Ui.skeleton "300px" ]

                    Broken e ->
                        [ Ui.errorNote "server health" e (Just CheckNow) ]

                    Got h ->
                        summaryCard h
                            :: List.map (groupSection model) (groups h.checks)
                            ++ [ rebootSection model
                               , Ui.hint
                                    [ text "Server checks run live. Host checks (firewall, ports, SSH, packages, disk, certificates) come from a read-only report the host refreshes every 15 minutes"
                                    , case h.hostCheckedAt of
                                        Just t ->
                                            span [] [ text "; last one ", Ui.time ctx t ]

                                        Nothing ->
                                            Ui.none
                                    , text ". Same list from a terminal: "
                                    , code [] [ text "lh server-health" ]
                                    , text "."
                                    ]
                               ]
               )
        )


groups : List HealthCheck -> List ( String, List HealthCheck )
groups checks =
    List.foldl
        (\c acc ->
            if List.any (\( g, _ ) -> g == c.group) acc then
                List.map
                    (\( g, cs ) ->
                        if g == c.group then
                            ( g, cs ++ [ c ] )

                        else
                            ( g, cs )
                    )
                    acc

            else
                acc ++ [ ( c.group, [ c ] ) ]
        )
        []
        checks


summaryCard : ServerHealth -> Html Msg
summaryCard h =
    let
        s =
            h.summary

        total =
            s.ok + s.warn + s.fail + s.unknown

        attention =
            List.filter needsAttention h.checks

        o =
            overall s

        headline =
            case o of
                Ok_ ->
                    "All " ++ String.fromInt total ++ " checks pass"

                Unknown ->
                    String.fromInt s.ok ++ " of " ++ String.fromInt total ++ " checks pass"

                _ ->
                    Format.plural (List.length attention) "thing needs" "things need" ++ " attention"

        tone =
            case o of
                Ok_ ->
                    "good"

                Warn ->
                    "warn"

                Fail ->
                    "bad"

                Unknown ->
                    "idle"
    in
    div [ class ("card summary-card " ++ tone) ]
        [ div [ class "summary-top" ]
            [ Ui.statusIcon 34 o
            , div []
                [ p [ class "summary-headline" ] [ text headline ]
                , p [ class "summary-counts" ]
                    [ span [ class "good-text" ] [ text (String.fromInt s.ok ++ " ok") ]
                    , Ui.viewIf (s.warn > 0) (span [ class "warn-text" ] [ text (Format.plural s.warn "warning" "warnings") ])
                    , Ui.viewIf (s.fail > 0) (span [ class "bad-text" ] [ text (String.fromInt s.fail ++ " failing") ])
                    , Ui.viewIf (s.unknown > 0) (span [] [ text (String.fromInt s.unknown ++ " not checked") ])
                    ]
                ]
            ]
        , Ui.viewIf (not (List.isEmpty attention))
            (ul [ class "jump-list" ]
                (List.map (\c -> li [] [ a [ href ("#check-" ++ c.id) ] [ Ui.statusIcon 16 c.status, span [ class "ellipsis" ] [ text c.title ] ] ]) attention)
            )
        ]


groupSection : Model -> ( String, List HealthCheck ) -> Html Msg
groupSection model ( name, checks ) =
    let
        bad =
            List.length (List.filter needsAttention checks)

        ok =
            List.length (List.filter (\c -> c.status == Ok_) checks)
    in
    Ui.section
        { title = name
        , action =
            Just
                (span
                    [ class
                        (if bad > 0 then
                            "small warn-text"

                         else
                            "small muted"
                        )
                    ]
                    [ text
                        (if bad > 0 then
                            String.fromInt bad ++ " to fix"

                         else
                            String.fromInt ok ++ " of " ++ String.fromInt (List.length checks) ++ " ok"
                        )
                    ]
                )
        , flush = True
        }
        [ ul [ class "rows" ] (List.indexedMap (checkRow model) checks) ]


checkRow : Model -> Int -> HealthCheck -> Html Msg
checkRow model i c =
    let
        body =
            div [ class "check-body" ]
                [ Ui.statusIcon 20 c.status
                , div [ class "grow" ]
                    [ p [ class "check-title" ] [ text c.title ]
                    , p
                        [ class "check-summary"
                        , classList [ ( "muted", not (needsAttention c) ) ]
                        ]
                        [ text c.summary ]
                    ]
                ]
    in
    if needsAttention c || c.status == Unknown then
        li [ class "row check", id ("check-" ++ c.id), Ui.stagger i ]
            [ body
            , Ui.viewIf (c.detail /= Nothing || c.fix /= Nothing)
                (div [ class "check-more" ]
                    [ case c.detail of
                        Just d ->
                            p [ class "small muted" ] [ text d ]

                        Nothing ->
                            Ui.none
                    , case c.fix of
                        Just f ->
                            fixView f

                        Nothing ->
                            Ui.none
                    ]
                )
            ]

    else
        case c.detail of
            Nothing ->
                li [ class "row check", id ("check-" ++ c.id), Ui.stagger i ] [ body ]

            Just d ->
                let
                    open =
                        Set.member c.id model.open
                in
                li [ class "row check", classList [ ( "open", open ) ], id ("check-" ++ c.id), Ui.stagger i ]
                    [ button
                        [ class "check-toggle"
                        , type_ "button"
                        , onClick (Toggle c.id)
                        , attribute "aria-expanded"
                            (if open then
                                "true"

                             else
                                "false"
                            )
                        ]
                        [ body, span [ class "chev" ] [ Icon.viewSized 16 Icon.chevronDown ] ]
                    , Ui.viewIf open (p [ class "small muted check-more" ] [ text d ])
                    ]


{-| Fixes that are a shell command get a copy button; prose fixes don't.
-}
fixView : String -> Html Msg
fixView fix =
    let
        commandish =
            List.any (\pre -> String.startsWith pre fix) [ "lh ", "apt", "ufw ", "systemctl ", "timedatectl ", "docker ", "reboot" ]

        cmd =
            -- "lh upgrade (or ...)" copies only the command part.
            (case String.indexes " (" fix of
                i :: _ ->
                    String.left i fix

                [] ->
                    fix
            )
                |> (\s ->
                        if String.endsWith "." s then
                            String.dropRight 1 s

                        else
                            s
                   )
    in
    if commandish then
        div [ class "fix-cmd" ]
            [ code [] [ text fix ]
            , Ui.copyButton "command" (CopyFix cmd)
            ]

    else
        p [ class "small fix" ] [ strong [ class "eyebrow" ] [ text "Fix " ], text fix ]


rebootSection : Model -> Html Msg
rebootSection model =
    let
        note =
            case model.reboot of
                Asking ->
                    "Asking the server to reboot…"

                Waiting w ->
                    if w.sawDown then
                        "Rebooting. Waiting for the server to come back…"

                    else
                        "Shutting down…"

                _ ->
                    "Restarts the whole machine, which finishes installing updates. Every app is down for a minute or two and comes back on its own."

        waiting =
            model.reboot /= Idle
    in
    Ui.section { title = "Reboot", action = Nothing, flush = True }
        [ ul [ class "rows" ]
            [ li [ class "row reboot-row" ]
                [ p [ class "grow small", classList [ ( "muted", not waiting ) ] ] [ text note ]
                , if waiting then
                    span [ class "spin reboot-spin" ] [ Icon.viewSized 18 Icon.restart ]

                  else
                    Ui.confirm
                        { armed = model.armed
                        , key = "reboot"
                        , arm = Arm
                        , onConfirm = Reboot
                        , label = [ Icon.viewSized 16 Icon.restart, text "Reboot" ]
                        , confirmLabel = "Tap to reboot"
                        , kind = "outline sm"
                        , disabled = False
                        , ariaLabel = Nothing
                        }
                ]
            ]
        ]
