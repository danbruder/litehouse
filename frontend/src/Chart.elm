module Chart exposing (Spark, sparkline)

{-| A 24-hour sparkline: a soft area for the value, a dashed line for the
bucket peak when there is one, and a scrubber you can drag a finger along.
The line draws itself in once when the chart first appears.
-}

import Format
import Html exposing (Html, div, text)
import Html.Attributes exposing (attribute, class)
import Html.Events exposing (on)
import Json.Decode as D
import Metrics exposing (Point)
import Svg
import Svg.Attributes as A
import Time
import Ui


type alias Spark msg =
    { id : String
    , points : List Point
    , max : Maybe Float
    , tone : String
    , format : Float -> String
    , hover : Maybe Int
    , onHover : Maybe Int -> msg
    , zone : Time.Zone
    }


width : Float
width =
    300


height : Float
height =
    56


sparkline : Spark msg -> Html msg
sparkline o =
    let
        indexed =
            List.indexedMap Tuple.pair o.points

        values =
            List.filterMap (\( _, p ) -> p.value) indexed

        peaks =
            List.filterMap (\( _, p ) -> p.peak) indexed

        count =
            List.length o.points
    in
    if List.isEmpty values then
        div [ class "spark empty-spark" ] [ text "no data yet" ]

    else
        let
            dataMax =
                Maybe.withDefault 0 (List.maximum (values ++ peaks))

            top =
                case o.max of
                    Just m ->
                        Basics.max m dataMax

                    Nothing ->
                        Basics.max (dataMax * 1.15) 0.000001

            xAt i =
                if count <= 1 then
                    width / 2

                else
                    toFloat i / toFloat (count - 1) * width

            yAt v =
                height - 2 - (v / top) * (height - 6)

            coords pick =
                List.filterMap (\( i, p ) -> pick p |> Maybe.map (\v -> ( xAt i, yAt v ))) indexed

            line =
                coords .value

            peakLine =
                coords .peak

            hovered =
                o.hover
                    |> Maybe.andThen (\i -> List.head (List.drop i o.points) |> Maybe.map (Tuple.pair i))

            hit =
                D.map2
                    (\x w ->
                        if w <= 0 || count == 0 then
                            o.onHover Nothing

                        else
                            o.onHover (Just (clamp 0 (count - 1) (round (x / w * toFloat (count - 1)))))
                    )
                    (D.field "offsetX" D.float)
                    (D.at [ "target", "clientWidth" ] D.float)
        in
        div [ class ("spark " ++ o.tone) ]
            [ Svg.svg
                [ A.viewBox ("0 0 " ++ String.fromFloat width ++ " " ++ String.fromFloat height)
                , A.preserveAspectRatio "none"
                , A.class "spark-svg"
                , attribute "aria-hidden" "true"
                ]
                [ Svg.defs []
                    [ Svg.linearGradient [ A.id ("g-" ++ o.id), A.x1 "0", A.y1 "0", A.x2 "0", A.y2 "1" ]
                        [ Svg.stop [ A.offset "0%", A.class "stop-top" ] []
                        , Svg.stop [ A.offset "100%", A.class "stop-bottom" ] []
                        ]
                    ]
                , Svg.path [ A.d (area line), A.fill ("url(#g-" ++ o.id ++ ")"), A.class "spark-area" ] []
                , if List.isEmpty peaks then
                    Svg.g [] []

                  else
                    Svg.path [ A.d (curve peakLine), A.class "spark-peak" ] []
                , Svg.path [ A.d (curve line), A.class "spark-line", attribute "pathLength" "1" ] []
                , case hovered of
                    Just ( i, _ ) ->
                        Svg.line [ A.x1 (String.fromFloat (xAt i)), A.x2 (String.fromFloat (xAt i)), A.y1 "0", A.y2 (String.fromFloat height), A.class "spark-cursor" ] []

                    Nothing ->
                        Svg.g [] []
                ]
            , case hovered of
                Just ( i, p ) ->
                    let
                        pct =
                            xAt i / width * 100

                        shift =
                            if pct > 70 then
                                "-100%"

                            else if pct < 30 then
                                "0"

                            else
                                "-50%"

                        label =
                            case ( p.value, p.peak ) of
                                ( Just v, Just pk ) ->
                                    "avg " ++ o.format v ++ " · peak " ++ o.format pk

                                ( Just v, Nothing ) ->
                                    o.format v

                                _ ->
                                    "no sample"
                    in
                    div [ class "spark-tip", Ui.vars [ ( "left", String.fromFloat pct ++ "%" ), ( "transform", "translateX(" ++ shift ++ ")" ) ] ]
                        [ div [ class "strong" ] [ text label ]
                        , div [ class "muted" ] [ text (Format.absolute o.zone (isoOf p.t)) ]
                        ]

                Nothing ->
                    Ui.none
            , div
                [ class "spark-hit"
                , on "pointermove" hit
                , on "pointerdown" hit
                , on "pointerleave" (D.succeed (o.onHover Nothing))
                ]
                []
            ]


{-| Back to an RFC 3339 stamp, so the tooltip shares `Format.absolute`.
-}
isoOf : Int -> String
isoOf millis =
    let
        days =
            floor (toFloat millis / 86400000)

        ( y, m, d ) =
            Format.civilFromDays days

        secs =
            (millis - days * 86400000) // 1000

        p2 v =
            String.padLeft 2 '0' (String.fromInt v)
    in
    String.fromInt y ++ "-" ++ p2 m ++ "-" ++ p2 d ++ "T" ++ p2 (secs // 3600) ++ ":" ++ p2 (modBy 60 (secs // 60)) ++ ":" ++ p2 (modBy 60 secs) ++ "Z"


{-| A smooth line that never overshoots its points: each segment is a cubic
whose control points sit level with its ends.
-}
curve : List ( Float, Float ) -> String
curve pts =
    case pts of
        [] ->
            ""

        ( x0, y0 ) :: rest ->
            let
                step ( x, y ) ( acc, ( px, py ) ) =
                    let
                        mx =
                            (px + x) / 2
                    in
                    ( acc ++ " C" ++ n mx ++ "," ++ n py ++ " " ++ n mx ++ "," ++ n y ++ " " ++ n x ++ "," ++ n y, ( x, y ) )
            in
            Tuple.first (List.foldl step ( "M" ++ n x0 ++ "," ++ n y0, ( x0, y0 ) ) rest)


area : List ( Float, Float ) -> String
area pts =
    case ( List.head pts, List.head (List.reverse pts) ) of
        ( Just ( fx, _ ), Just ( lx, _ ) ) ->
            curve pts ++ " L" ++ n lx ++ "," ++ n height ++ " L" ++ n fx ++ "," ++ n height ++ " Z"

        _ ->
            ""


n : Float -> String
n v =
    String.fromFloat (toFloat (round (v * 10)) / 10)
