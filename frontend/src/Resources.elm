module Resources exposing (Hover, view)

{-| CPU, memory and disk as three tiles: the number you came for in big
type, the day's shape underneath.
-}

import Api exposing (MetricSample)
import Chart
import Format
import Html exposing (Html, div, span, text)
import Html.Attributes exposing (class)
import Metrics
import Page exposing (Ctx)
import Time
import Ui


{-| Which chart is being scrubbed, and where.
-}
type alias Hover =
    Maybe ( String, Int )


view :
    { ctx : Ctx
    , id : String
    , samples : List MetricSample
    , diskLabel : String
    , hover : Hover
    , onHover : Hover -> msg
    }
    -> Html msg
view o =
    let
        chart key tone mx fmt points =
            Chart.sparkline
                { id = o.id ++ "-" ++ key
                , points = points
                , max = mx
                , tone = tone
                , format = fmt
                , hover =
                    case o.hover of
                        Just ( k, i ) ->
                            if k == key then
                                Just i

                            else
                                Nothing

                        Nothing ->
                            Nothing
                , onHover = \h -> o.onHover (Maybe.map (Tuple.pair key) h)
                , zone = o.ctx.zone
                }

        cpu =
            Metrics.recentCpu (Time.posixToMillis o.ctx.now) o.samples

        peak =
            Metrics.peakCpu o.samples

        mem =
            Metrics.latest .mem o.samples

        disk =
            Metrics.latest .disk o.samples

        pct v =
            String.fromFloat (toFloat (round (v * 10)) / 10) ++ "%"
    in
    div [ class "stats" ]
        [ tile 0
            "wide"
            "CPU"
            (Maybe.map pct cpu)
            (String.fromInt Metrics.bucketMinutes
                ++ "m avg"
                ++ (case peak of
                        Just p ->
                            " · peak " ++ String.fromInt (round p) ++ "%"

                        Nothing ->
                            ""
                   )
            )
            (chart "cpu" "signal" (Just 100) pct (Metrics.bucketCpu o.samples))
        , tile 1 "" "Memory" (Maybe.map Format.bytes mem) "24h" (chart "mem" "warn" Nothing Format.bytes (Metrics.series .mem o.samples))
        , tile 2 "" o.diskLabel (Maybe.map Format.bytes disk) "24h" (chart "disk" "good" Nothing Format.bytes (Metrics.series .disk o.samples))
        ]


tile : Int -> String -> String -> Maybe String -> String -> Html msg -> Html msg
tile i extra label value sub chart =
    div [ class ("stat " ++ extra), Ui.stagger i ]
        [ div [ class "stat-head" ]
            [ span [ class "eyebrow" ] [ text label ]
            , span [ class "stat-sub" ] [ text sub ]
            ]
        , div [ class "stat-value" ] [ text (Maybe.withDefault "—" value) ]
        , chart
        ]
