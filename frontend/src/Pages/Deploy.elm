module Pages.Deploy exposing (Model, Msg, init, refresh, subscriptions, update, view)

{-| `/apps/:name/deploys/:id`. There's no endpoint for one deploy: the app's
deploy list already carries everything (and, first, which one is newest),
so this looks the id up in it. It polls while the deploy is in progress.
-}

import Api exposing (Deploy)
import Browser.Dom as Dom
import Format
import Html exposing (Html, a, code, div, h2, p, pre, span, text)
import Html.Attributes exposing (class, href, id, rel, target)
import Logs
import Page exposing (Ctx, Out(..), Remote(..))
import Process
import Route
import Task
import Time
import Ui


type alias Model =
    { name : String
    , id : String
    , deploys : Remote (List Deploy)
    , repo : Maybe String
    , logs : Maybe Logs.Model
    }


type Msg
    = GotDeploys (Result Api.Error (List Deploy))
    | GotApp (Result Api.Error Api.AppDetail)
    | Tick
    | CopyLog
    | CopyText String String
    | LogsMsg Logs.Msg
    | Retry
    | NoOp


init : String -> String -> ( Model, Cmd Msg )
init name deployId =
    let
        m =
            { name = name, id = deployId, deploys = Loading, repo = Nothing, logs = Nothing }
    in
    ( m, refresh m )


refresh : Model -> Cmd Msg
refresh model =
    Cmd.batch [ Api.deploys model.name 50 GotDeploys, Api.appDetail model.name GotApp ]


current : Model -> Maybe Deploy
current model =
    Page.toMaybe model.deploys
        |> Maybe.andThen (List.filter (\d -> d.id == model.id) >> List.head)


isLatest : Model -> Bool
isLatest model =
    case model.deploys of
        Got (d :: _) ->
            d.id == model.id

        _ ->
            False


subscriptions : Model -> Sub Msg
subscriptions model =
    Sub.batch
        [ if Maybe.map .status (current model) == Just "in_progress" then
            Time.every 3000 (\_ -> Tick)

          else
            Sub.none
        , case model.logs of
            Just l ->
                Sub.map LogsMsg (Logs.subscriptions l)

            Nothing ->
                Sub.none
        ]


update : Ctx -> Msg -> Model -> ( Model, Cmd Msg, Out )
update _ msg model =
    case msg of
        GotDeploys r ->
            let
                ( v, out ) =
                    Page.loaded model.deploys r

                m =
                    { model | deploys = v }

                ( m2, logCmd ) =
                    -- The app's live logs only belong under its newest deploy.
                    if isLatest m && m.logs == Nothing then
                        let
                            ( l, c ) =
                                Logs.init m.name
                        in
                        ( { m | logs = Just l }, Cmd.map LogsMsg c )

                    else
                        ( m, Cmd.none )
            in
            ( m2
            , Cmd.batch [ logCmd, Process.sleep 30 |> Task.andThen (\_ -> Dom.setViewportOf "deploy-log" 0 1.0e9) |> Task.attempt (\_ -> NoOp) ]
            , out
            )

        GotApp r ->
            ( { model | repo = Result.toMaybe r |> Maybe.andThen .repo }, Cmd.none, Quiet )

        Tick ->
            ( model, Api.deploys model.name 50 GotDeploys, Quiet )

        Retry ->
            ( { model | deploys = Loading }, refresh model, Quiet )

        CopyLog ->
            ( model, Cmd.none, Copy (Maybe.withDefault "" (Maybe.map .log (current model))) "Deploy log" )

        CopyText t label ->
            ( model, Cmd.none, Copy t label )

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

        NoOp ->
            ( model, Cmd.none, Quiet )


view : Ctx -> Model -> Html Msg
view ctx model =
    let
        back =
            Just ( Route.appTabHref model.name Route.Deploys, model.name )

        head title meta =
            Ui.pageHead { back = back, title = title, meta = meta, actions = [] }
    in
    case model.deploys of
        Loading ->
            div [ class "page" ] [ head [ text "Deploy" ] [], Ui.skeleton "120px", Ui.skeleton "260px" ]

        Broken e ->
            div [ class "page" ] [ head [ text "Deploy" ] [], Ui.errorNote "this deploy" e (Just Retry) ]

        Got _ ->
            case current model of
                Nothing ->
                    div [ class "page" ] [ head [ text "Deploy" ] [], Ui.empty "That deploy isn't among this app's last 50." ]

                Just d ->
                    div [ class "page" ]
                        [ head
                            [ text "Deploy ", span [ class "mono title-id" ] [ text (String.left 8 d.id) ] ]
                            [ Ui.statusChip d.status
                            , span []
                                [ Ui.time ctx d.createdAt
                                , case ( d.status /= "in_progress", Format.duration d.createdAt d.updatedAt ) of
                                    ( True, Just took ) ->
                                        text (" · took " ++ took)

                                    _ ->
                                        Ui.none
                                ]
                            ]
                        , case d.error of
                            Just err ->
                                div [ class "banner bad" ] [ div [] [ p [ class "eyebrow" ] [ text "Error" ], p [ class "break" ] [ text err ] ] ]

                            Nothing ->
                                Ui.none
                        , Ui.section { title = "Details", action = Nothing, flush = False }
                            [ Ui.facts
                                (List.filterMap identity
                                    [ d.gitSha
                                        |> Maybe.map
                                            (\sha ->
                                                Ui.fact "Commit"
                                                    [ span [ class "fact-line" ]
                                                        [ case model.repo of
                                                            Just repo ->
                                                                a [ class "mono break", href ("https://github.com/" ++ repo ++ "/commit/" ++ sha), target "_blank", rel "noopener noreferrer" ] [ text sha ]

                                                            Nothing ->
                                                                span [ class "mono break" ] [ text sha ]
                                                        , Ui.copyButton "commit" (CopyText sha "Commit")
                                                        ]
                                                    ]
                                            )
                                    , Just
                                        (Ui.fact "Image"
                                            [ span [ class "fact-line" ]
                                                [ code [ class "break" ] [ text d.image ]
                                                , Ui.copyButton "image" (CopyText d.image "Image")
                                                ]
                                            ]
                                        )
                                    , Just (Ui.fact "Started" [ text (Format.absolute ctx.zone d.createdAt) ])
                                    ]
                                )
                            ]
                        , Ui.section
                            { title =
                                if d.status == "in_progress" then
                                    "Deploy log · in progress"

                                else
                                    "Deploy log"
                            , action = Just (Ui.btn "ghost sm" { onPress = CopyLog, busy = False, disabled = False } [ text "Copy" ])
                            , flush = True
                            }
                            [ pre [ id "deploy-log", class "log" ]
                                [ text
                                    (if String.isEmpty d.log then
                                        "(no log recorded for this deploy)"

                                     else
                                        d.log
                                    )
                                ]
                            ]
                        , case model.logs of
                            Just l ->
                                Html.section [ class "block" ]
                                    [ div [ class "block-head" ] [ h2 [] [ text "App logs" ] ]
                                    , Ui.hint [ text "Live output from the app's running container, not specific to this deploy." ]
                                    , Html.map LogsMsg (Logs.view l)
                                    ]

                            Nothing ->
                                Ui.none
                        ]
