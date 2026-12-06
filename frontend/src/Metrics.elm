module Metrics exposing (Point, bucketMinutes, bucketCpu, latest, peakCpu, recentCpu, series)

{-| CPU is sampled once a minute, and a one-minute busy fraction is bursty:
a box that's half loaded reads as a band flipping between ~100% and ~1%.
Averaging into fixed wall-clock buckets shows the sustained load, and each
bucket's peak is kept so short spikes aren't hidden either.
-}

import Api exposing (MetricSample)
import Dict
import Format


type alias Point =
    { t : Int
    , value : Maybe Float
    , peak : Maybe Float
    }


bucketMinutes : Int
bucketMinutes =
    15


mean : List Float -> Maybe Float
mean xs =
    if List.isEmpty xs then
        Nothing

    else
        Just (List.sum xs / toFloat (List.length xs))


bucketCpu : List MetricSample -> List Point
bucketCpu samples =
    let
        size =
            bucketMinutes * 60000

        add s acc =
            case Format.parseTime s.ts of
                Nothing ->
                    acc

                Just t ->
                    let
                        key =
                            (t // size) * size

                        vals =
                            Maybe.withDefault [] (Dict.get key acc)
                    in
                    Dict.insert key
                        (case s.cpu of
                            Just c ->
                                c :: vals

                            Nothing ->
                                vals
                        )
                        acc
    in
    List.foldl add Dict.empty samples
        |> Dict.toList
        |> List.map (\( key, vals ) -> { t = key, value = mean vals, peak = List.maximum vals })


{-| Mean CPU over the trailing bucket: the headline number. One sample is as
likely to read 1% as 95% on a bursty box.
-}
recentCpu : Int -> List MetricSample -> Maybe Float
recentCpu nowMillis samples =
    samples
        |> List.filter (\s -> Maybe.withDefault 0 (Format.parseTime s.ts) >= nowMillis - bucketMinutes * 60000)
        |> List.filterMap .cpu
        |> mean


peakCpu : List MetricSample -> Maybe Float
peakCpu samples =
    List.maximum (List.filterMap .cpu samples)


series : (MetricSample -> Maybe Float) -> List MetricSample -> List Point
series pick samples =
    List.filterMap
        (\s -> Format.parseTime s.ts |> Maybe.map (\t -> { t = t, value = pick s, peak = Nothing }))
        samples


latest : (MetricSample -> Maybe Float) -> List MetricSample -> Maybe Float
latest pick samples =
    List.foldl
        (\s acc ->
            case pick s of
                Just v ->
                    Just v

                Nothing ->
                    acc
        )
        Nothing
        samples
