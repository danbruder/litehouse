module FormatTest exposing (suite)

import Api
import Expect
import Format
import Metrics
import Route
import Test exposing (Test, describe, test)
import Time
import Url


at : String -> Time.Posix
at s =
    Time.millisToPosix (Maybe.withDefault 0 (Format.parseTime s))


suite : Test
suite =
    describe "litehouse admin"
        [ describe "parseTime"
            [ test "Z" <| \_ -> Format.parseTime "1970-01-02T00:00:00Z" |> Expect.equal (Just 86400000)
            , test "fractional seconds" <| \_ -> Format.parseTime "1970-01-01T00:00:01.250999Z" |> Expect.equal (Just 1250)
            , test "offset" <| \_ -> Format.parseTime "1970-01-01T01:00:00+01:00" |> Expect.equal (Just 0)
            , test "space and no zone is UTC" <| \_ -> Format.parseTime "2026-12-06 16:28:44" |> Expect.equal (Format.parseTime "2026-12-06T16:28:44Z")
            , test "garbage" <| \_ -> Format.parseTime "soon" |> Expect.equal Nothing
            ]
        , test "civil days round trip" <|
            \_ ->
                List.map (\d -> Format.daysFromCivil |> (\f -> let ( y, m, dd ) = Format.civilFromDays d in f y m dd)) [ -800, 0, 19700, 20428, 73000 ]
                    |> Expect.equal [ -800, 0, 19700, 20428, 73000 ]
        , describe "relative"
            [ test "minutes" <| \_ -> Format.relative (at "2026-12-06T12:10:00Z") "2026-12-06T12:00:00Z" |> Expect.equal "10m ago"
            , test "future is just now" <| \_ -> Format.relative (at "2026-12-06T12:00:00Z") "2026-12-06T12:10:00Z" |> Expect.equal "just now"
            , test "days" <| \_ -> Format.relative (at "2026-12-06T12:00:00Z") "2026-12-03T11:00:00Z" |> Expect.equal "3d ago"
            ]
        , describe "day"
            [ test "this year, never shifted by zone" <| \_ -> Format.day (at "2026-12-06T23:00:00Z") "2026-12-05" |> Expect.equal "Sat, Dec 5"
            , test "another year" <| \_ -> Format.day (at "2026-12-06T00:00:00Z") "2025-01-01" |> Expect.equal "Wed, Jan 1, 2025"
            ]
        , test "todayUtc" <| \_ -> Format.todayUtc (at "2026-03-01T00:30:00Z") |> Expect.equal "2026-03-01"
        , describe "bytes"
            [ test "plain bytes" <| \_ -> Format.bytes 512 |> Expect.equal "512 B"
            , test "megabytes" <| \_ -> Format.bytes (13.4 * 1048576) |> Expect.equal "13.4 MB"
            , test "gigabytes" <| \_ -> Format.bytes (1024 * 1048576) |> Expect.equal "1.0 GB"
            ]
        , test "duration" <| \_ -> Format.duration "2026-12-06T12:00:00Z" "2026-12-06T12:01:05Z" |> Expect.equal (Just "1m 5s")
        , describe "cpu buckets"
            [ test "averages and keeps the peak" <|
                \_ ->
                    Metrics.bucketCpu
                        [ sample "2026-12-06T12:00:00Z" 10
                        , sample "2026-12-06T12:05:00Z" 90
                        , sample "2026-12-06T12:16:00Z" 4
                        ]
                        |> List.map (\p -> ( p.value, p.peak ))
                        |> Expect.equal [ ( Just 50, Just 90 ), ( Just 4, Just 4 ) ]
            , test "recent average looks back one bucket" <|
                \_ ->
                    Metrics.recentCpu (Time.posixToMillis (at "2026-12-06T12:20:00Z"))
                        [ sample "2026-12-06T12:00:00Z" 100, sample "2026-12-06T12:10:00Z" 20, sample "2026-12-06T12:19:00Z" 40 ]
                        |> Expect.equal (Just 30)
            ]
        , describe "routes"
            [ test "app tab" <| \_ -> route "/apps/my%20app?tab=logs" |> Expect.equal (Just (Route.App "my app" Route.Logs))
            , test "unknown tab is overview" <| \_ -> route "/apps/x?tab=nope" |> Expect.equal (Just (Route.App "x" Route.Overview))
            , test "deploy" <| \_ -> route "/apps/x/deploys/abc" |> Expect.equal (Just (Route.Deploy "x" "abc"))
            , test "href round trip" <| \_ -> route (Route.appTabHref "a b" Route.Backups) |> Expect.equal (Just (Route.App "a b" Route.Backups))
            ]
        ]


sample : String -> Float -> Api.MetricSample
sample ts cpu =
    { ts = ts, cpu = Just cpu, mem = Nothing, disk = Nothing }


route : String -> Maybe Route.Route
route path =
    Url.fromString ("https://admin.example.com" ++ path) |> Maybe.map Route.fromUrl
