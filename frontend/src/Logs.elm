module Logs exposing (Model, Msg, init, subscriptions, update, view)

{-| A live tail of an app's container logs (`GET /api/apps/:name/logs`,
the same one-shot endpoint the CLI uses, polled), with the controls you
reach for once a log is useful: pause, a filter, how many lines, wrap,
copy and download. It follows the bottom only while you're at the bottom,
so scrolling up to read isn't yanked away.
-}

import Api
import Browser.Dom as Dom
import File.Download
import Html exposing (Html, button, div, input, label, option, pre, select, span, text)
import Html.Attributes exposing (attribute, class, classList, id, placeholder, selected, title, type_, value)
import Html.Events exposing (on, onClick, onInput)
import Icon
import Json.Decode as D
import Process
import Page exposing (Out(..), Remote(..))
import Task
import Time
import Ui


type alias Model =
    { app : String
    , log : Remote String
    , paused : Bool
    , lines : Int
    , filter : String
    , wrap : Bool
    , pinned : Bool
    , fetching : Bool
    }


type Msg
    = GotLog (Result Api.Error String)
    | Tick
    | Refresh
    | TogglePause
    | SetLines String
    | SetFilter String
    | ToggleWrap
    | CopyAll
    | Download
    | Scrolled Bool
    | Latest
    | NoOp


init : String -> ( Model, Cmd Msg )
init app =
    ( { app = app
      , log = Loading
      , paused = False
      , lines = 300
      , filter = ""
      , wrap = True
      , pinned = True
      , fetching = True
      }
    , Api.logs app 300 GotLog
    )


subscriptions : Model -> Sub Msg
subscriptions model =
    if model.paused then
        Sub.none

    else
        Time.every 5000 (\_ -> Tick)


logId : Model -> String
logId model =
    "log-" ++ model.app


toBottom : Model -> Cmd Msg
toBottom model =
    -- After the next render, so the new text is there to scroll past.
    Process.sleep 30
        |> Task.andThen (\_ -> Dom.setViewportOf (logId model) 0 1.0e9)
        |> Task.attempt (\_ -> NoOp)


shown : Model -> String
shown model =
    let
        all =
            Maybe.withDefault "" (Page.toMaybe model.log)

        needle =
            String.toLower (String.trim model.filter)
    in
    if needle == "" then
        all

    else
        String.lines all
            |> List.filter (\l -> String.contains needle (String.toLower l))
            |> String.join "\n"


update : Msg -> Model -> ( Model, Cmd Msg, Out )
update msg model =
    case msg of
        GotLog r ->
            let
                ( log, out ) =
                    Page.loaded model.log r

                m =
                    { model | log = log, fetching = False }
            in
            ( m
            , if m.pinned then
                toBottom m

              else
                Cmd.none
            , out
            )

        Tick ->
            if model.fetching then
                ( model, Cmd.none, Quiet )

            else
                ( { model | fetching = True }, Api.logs model.app model.lines GotLog, Quiet )

        Refresh ->
            ( { model | fetching = True }, Api.logs model.app model.lines GotLog, Quiet )

        TogglePause ->
            ( { model | paused = not model.paused }, Cmd.none, Quiet )

        SetLines s ->
            let
                n =
                    Maybe.withDefault 300 (String.toInt s)
            in
            ( { model | lines = n, fetching = True }, Api.logs model.app n GotLog, Quiet )

        SetFilter s ->
            ( { model | filter = s }, Cmd.none, Quiet )

        ToggleWrap ->
            ( { model | wrap = not model.wrap }, Cmd.none, Quiet )

        CopyAll ->
            ( model, Cmd.none, Copy (shown model) "Logs" )

        Download ->
            ( model, File.Download.string (model.app ++ "-logs.txt") "text/plain" (shown model), Quiet )

        Scrolled atBottom ->
            ( { model | pinned = atBottom }, Cmd.none, Quiet )

        Latest ->
            ( { model | pinned = True }, toBottom model, Quiet )

        NoOp ->
            ( model, Cmd.none, Quiet )


view : Model -> Html Msg
view model =
    let
        text_ =
            shown model

        filtered =
            String.trim model.filter /= ""

        hidden =
            if filtered then
                List.length (String.lines (Maybe.withDefault "" (Page.toMaybe model.log))) - List.length (String.lines text_)

            else
                0

        tool label msg icon on =
            button
                [ class "tool"
                , classList [ ( "on", on ) ]
                , type_ "button"
                , onClick msg
                , attribute "aria-label" label
                , title label
                ]
                [ Icon.viewSized 16 icon ]

        scrollDecoder =
            D.map3 (\h t c -> Scrolled (h - t - c < 24))
                (D.at [ "target", "scrollHeight" ] D.float)
                (D.at [ "target", "scrollTop" ] D.float)
                (D.at [ "target", "clientHeight" ] D.float)
    in
    div [ class "terminal" ]
        [ div [ class "terminal-bar" ]
            [ label [ class "filter terminal-filter" ]
                [ Icon.viewSized 15 Icon.search
                , input [ type_ "search", placeholder "Filter lines", attribute "aria-label" "Filter log lines", value model.filter, onInput SetFilter ] []
                ]
            , div [ class "terminal-tools" ]
                [ tool
                    (if model.paused then
                        "Resume"

                     else
                        "Pause"
                    )
                    TogglePause
                    (if model.paused then
                        Icon.play

                     else
                        Icon.pause
                    )
                    model.paused
                , select [ class "tool-select", attribute "aria-label" "How many lines to tail", onInput SetLines ]
                    (List.map
                        (\n -> option [ value (String.fromInt n), selected (n == model.lines) ] [ text (String.fromInt n ++ " lines") ])
                        [ 100, 300, 1000, 5000 ]
                    )
                , span [ class "grow" ] []
                , button [ class "tool", type_ "button", onClick Refresh, attribute "aria-label" "Refresh", title "Refresh" ]
                    [ span [ classList [ ( "spin", model.fetching ) ] ] [ Icon.viewSized 16 Icon.restart ] ]
                , tool "Wrap lines" ToggleWrap Icon.wrap model.wrap
                , tool "Copy logs" CopyAll Icon.copy False
                , tool "Download logs" Download Icon.download False
                ]
            ]
        , div [ class "terminal-status" ]
            [ span
                [ class "dot"
                , class
                    (if model.paused then
                        "idle"

                     else
                        "good live"
                    )
                ]
                []
            , text
                (if model.paused then
                    "paused"

                 else
                    "live"
                )
            , Ui.viewIf filtered (text (" · " ++ String.fromInt hidden ++ " lines hidden"))
            ]
        , case model.log of
            Broken e ->
                div [ class "pad" ] [ Ui.errorNote "logs" e (Just Refresh) ]

            _ ->
                Ui.none
        , div [ class "terminal-body" ]
            [ pre
                [ id (logId model)
                , class "log"
                , classList [ ( "nowrap", not model.wrap ) ]
                , on "scroll" scrollDecoder
                ]
                [ text
                    (case model.log of
                        Loading ->
                            "loading…"

                        _ ->
                            if String.isEmpty text_ then
                                if filtered then
                                    "(no lines match the filter)"

                                else
                                    "(no logs yet)"

                            else
                                text_
                    )
                ]
            , Ui.viewIf (not model.pinned)
                (button [ class "latest", type_ "button", onClick Latest ] [ Icon.viewSized 14 Icon.arrowDown, text "Latest" ])
            ]
        ]
