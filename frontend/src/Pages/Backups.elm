module Pages.Backups exposing (Model, Msg, init, refresh, subscriptions, update, view)

{-| `/backups`: the daily run's status, a button to run one now, and every
backup file in S3, newest first.
-}

import Api exposing (BackupCatalogEntry)
import Format
import Html exposing (Html, a, code, div, li, option, p, select, span, strong, text, ul)
import Html.Attributes exposing (attribute, class, href, selected, title, value)
import Html.Events exposing (onInput)
import Icon
import Page exposing (Ctx, Out(..), Remote(..), Tone(..))
import Route
import Set
import Time
import Ui


type alias Model =
    { catalog : Remote (List BackupCatalogEntry)
    , status : Remote Api.BackupStatus
    , app : String
    , running : Bool
    }


type Msg
    = GotCatalog (Result Api.Error (List BackupCatalogEntry))
    | GotStatus (Result Api.Error Api.BackupStatus)
    | Tick
    | Run
    | Ran (Result Api.Error Api.BackupReport)
    | PickApp String
    | Retry


init : ( Model, Cmd Msg )
init =
    let
        m =
            { catalog = Loading, status = Loading, app = "all", running = False }
    in
    ( m, refresh m )


refresh : Model -> Cmd Msg
refresh _ =
    Cmd.batch [ Api.backupCatalog GotCatalog, Api.backupStatus GotStatus ]


subscriptions : Model -> Sub Msg
subscriptions _ =
    Time.every 30000 (\_ -> Tick)


update : Ctx -> Msg -> Model -> ( Model, Cmd Msg, Out )
update _ msg model =
    case msg of
        GotCatalog r ->
            let
                ( v, out ) =
                    Page.loaded model.catalog r
            in
            ( { model | catalog = v }, Cmd.none, out )

        GotStatus r ->
            let
                ( v, out ) =
                    Page.loaded model.status r
            in
            ( { model | status = v }, Cmd.none, out )

        Tick ->
            ( model, refresh model, Quiet )

        Retry ->
            ( { model | catalog = Loading }, refresh model, Quiet )

        PickApp a ->
            ( { model | app = a }, Cmd.none, Quiet )

        Run ->
            ( { model | running = True }, Api.runBackup Ran, Quiet )

        Ran r ->
            let
                m =
                    { model | running = False }
            in
            case r of
                Ok rep ->
                    ( m
                    , refresh m
                    , if List.isEmpty rep.failed then
                        Toast Good ("Backup finished: " ++ Format.plural (List.length rep.succeeded) "app" "apps") Nothing

                      else
                        Toast Bad
                            ("Backup finished with " ++ Format.plural (List.length rep.failed) "failure" "failures")
                            (Just (String.join ", " (List.map Tuple.first rep.failed)))
                    )

                Err e ->
                    ( m, Cmd.none, Page.fail "Backup failed" e )


view : Ctx -> Model -> Html Msg
view ctx model =
    div [ class "page" ]
        [ Ui.pageHead
            { back = Nothing
            , title = [ text "Backups" ]
            , meta = [ text "Daily snapshots of every app's /data to S3, kept for 14 days." ]
            , actions =
                [ Ui.btn "primary" { onPress = Run, busy = False, disabled = model.running }
                    [ Icon.viewSized 16 Icon.backups
                    , text
                        (if model.running then
                            "Running…"

                         else
                            "Run backup now"
                        )
                    ]
                ]
            }
        , statusCard ctx model
        , catalogSection ctx model
        ]


statusCard : Ctx -> Model -> Html Msg
statusCard ctx model =
    let
        report =
            Page.toMaybe model.status |> Maybe.andThen .lastReport

        failed =
            Maybe.withDefault [] (Maybe.map .failed report)
    in
    Ui.section { title = "Status", action = Nothing, flush = False }
        [ div [ class "duo" ]
            [ div []
                [ p [ class "eyebrow" ] [ text "Last clean day" ]
                , p [ class "big-number" ]
                    [ text
                        (Page.toMaybe model.status
                            |> Maybe.andThen .lastDate
                            |> Maybe.map (Format.day ctx.now)
                            |> Maybe.withDefault "—"
                        )
                    ]
                ]
            , div []
                [ p [ class "eyebrow" ] [ text "Last run" ]
                , case report of
                    Just r ->
                        div []
                            [ p [ class "big-number with-dot" ]
                                [ Ui.statusDot
                                    (if List.isEmpty failed then
                                        "succeeded"

                                     else
                                        "failed"
                                    )
                                , Ui.time ctx r.ranAt
                                ]
                            , p [ class "small muted" ]
                                [ text (String.fromInt (List.length r.succeeded) ++ " ok")
                                , Ui.viewIf (not (List.isEmpty failed)) (span [ class "bad-text" ] [ text (" · " ++ String.fromInt (List.length failed) ++ " failed") ])
                                ]
                            ]

                    Nothing ->
                        p [ class "big-number" ] [ text "—" ]
                ]
            ]
        , Ui.viewIf (not (List.isEmpty failed))
            (ul [ class "failures" ]
                (List.map
                    (\( name, err ) ->
                        li [] [ a [ class "strong", href (Route.appTabHref name Route.Backups) ] [ text name ], text (": " ++ err) ]
                    )
                    failed
                )
            )
        , Ui.hint
            [ text "A day is only stamped once every app backs up with zero failures. To roll one app back to a date, open the app's Backups tab. Full disaster recovery is "
            , code [] [ text "lh restore --yes" ]
            , text "."
            ]
        ]


catalogSection : Ctx -> Model -> Html Msg
catalogSection ctx model =
    case model.catalog of
        Loading ->
            Ui.section { title = "Catalog", action = Nothing, flush = True } [ Ui.skeletonRows 4 ]

        Broken e ->
            Ui.section { title = "Catalog", action = Nothing, flush = False } [ Ui.errorNote "the backup catalog" e (Just Retry) ]

        Got [] ->
            Ui.section { title = "Catalog", action = Nothing, flush = False } [ Ui.empty "No backups recorded yet. The catalog fills in as backups run." ]

        Got all ->
            let
                names =
                    all |> List.map .appName |> Set.fromList |> Set.toList

                rows =
                    all
                        |> List.filter (\b -> model.app == "all" || b.appName == model.app)
                        |> List.sortBy (\b -> negate (Maybe.withDefault 0 (Format.parseTime b.createdAt)))

                total =
                    List.sum (List.map .size rows)
            in
            Ui.section
                { title = Format.plural (List.length rows) "file" "files" ++ " · " ++ Format.bytes total
                , action =
                    Just
                        (select [ class "pill-select", attribute "aria-label" "Filter by app", onInput PickApp ]
                            (option [ value "all", selected (model.app == "all") ] [ text "All apps" ]
                                :: List.map (\n -> option [ value n, selected (model.app == n) ] [ text n ]) names
                            )
                        )
                , flush = True
                }
                [ ul [ class "rows" ]
                    (List.indexedMap
                        (\i b ->
                            li [ class "row catalog-row", Ui.stagger i ]
                                [ a [ class "strong catalog-app", href (Route.appTabHref b.appName Route.Backups) ] [ text b.appName ]
                                , span [ class "mono ellipsis catalog-key", title b.key ] [ text b.key ]
                                , span [ class "catalog-size" ] [ text (Format.bytes b.size) ]
                                , span [ class "catalog-age" ] [ Ui.time ctx b.createdAt ]
                                ]
                        )
                        rows
                    )
                ]
