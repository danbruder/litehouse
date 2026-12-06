module Format exposing
    ( absolute
    , bytes
    , civilFromDays
    , day
    , daysFromCivil
    , duration
    , host
    , parseTime
    , plural
    , relative
    , shortSha
    , todayUtc
    , uptime
    )

{-| Times, sizes and words, the way every page writes them. Times from the
server are RFC 3339 strings; relative ones need `now`, and wall-clock ones
the browser's zone.
-}

import Time exposing (Month(..), Weekday(..))


{-| Milliseconds since the epoch, or Nothing if it isn't a timestamp.
Accepts `2026-12-06T16:28:44Z`, fractional seconds, `+01:00` offsets and a
space instead of `T` (zone-less times are UTC).
-}
parseTime : String -> Maybe Int
parseTime s =
    let
        int a b =
            String.toInt (String.slice a b s)
    in
    case ( ( int 0 4, int 5 7, int 8 10 ), ( int 11 13, int 14 16, int 17 19 ) ) of
        ( ( Just y, Just mo, Just d ), ( Just h, Just mi, Just sec ) ) ->
            let
                rest =
                    String.dropLeft 19 s

                fracDigits =
                    if String.startsWith "." rest then
                        String.dropLeft 1 rest
                            |> String.toList
                            |> List.filter Char.isDigit
                            |> List.take 3
                            |> String.fromList

                    else
                        ""

                millis =
                    if String.isEmpty fracDigits then
                        0

                    else
                        String.toInt (String.padRight 3 '0' fracDigits) |> Maybe.withDefault 0

                zone =
                    String.right 6 s

                offsetMins =
                    if String.endsWith "Z" s then
                        0

                    else if String.startsWith "+" zone || String.startsWith "-" zone then
                        case ( String.toInt (String.slice 1 3 zone), String.toInt (String.slice 4 6 zone) ) of
                            ( Just oh, Just om ) ->
                                (if String.startsWith "-" zone then
                                    -1

                                 else
                                    1
                                )
                                    * (oh * 60 + om)

                            _ ->
                                0

                    else
                        0
            in
            Just
                ((daysFromCivil y mo d * 86400 + h * 3600 + mi * 60 + sec - offsetMins * 60) * 1000 + millis)

        _ ->
            Nothing


{-| Days since 1970-01-01 for a proleptic Gregorian date.
-}
daysFromCivil : Int -> Int -> Int -> Int
daysFromCivil y m d =
    let
        y2 =
            if m <= 2 then
                y - 1

            else
                y

        era =
            floor (toFloat y2 / 400)

        yoe =
            y2 - era * 400

        mp =
            modBy 12 (m + 9)

        doy =
            (153 * mp + 2) // 5 + d - 1

        doe =
            yoe * 365 + yoe // 4 - yoe // 100 + doy
    in
    era * 146097 + doe - 719468


civilFromDays : Int -> ( Int, Int, Int )
civilFromDays days =
    let
        z =
            days + 719468

        era =
            floor (toFloat z / 146097)

        doe =
            z - era * 146097

        yoe =
            (doe - doe // 1460 + doe // 36524 - doe // 146096) // 365

        doy =
            doe - (365 * yoe + yoe // 4 - yoe // 100)

        mp =
            (5 * doy + 2) // 153

        d =
            doy - (153 * mp + 2) // 5 + 1

        m =
            if mp < 10 then
                mp + 3

            else
                mp - 9

        y =
            yoe + era * 400
    in
    ( if m <= 2 then
        y + 1

      else
        y
    , m
    , d
    )


pad2 : Int -> String
pad2 n =
    String.padLeft 2 '0' (String.fromInt n)


{-| Today's UTC date as YYYY-MM-DD (backup days are UTC).
-}
todayUtc : Time.Posix -> String
todayUtc now =
    let
        ( y, m, d ) =
            civilFromDays (Time.posixToMillis now // 86400000)
    in
    String.fromInt y ++ "-" ++ pad2 m ++ "-" ++ pad2 d


{-| "just now", "5m ago", "3h ago", "2d ago".
-}
relative : Time.Posix -> String -> String
relative now stamp =
    case parseTime stamp of
        Nothing ->
            stamp

        Just t ->
            let
                secs =
                    max 0 ((Time.posixToMillis now - t) // 1000)
            in
            if secs < 60 then
                "just now"

            else if secs < 3600 then
                String.fromInt (secs // 60) ++ "m ago"

            else if secs < 86400 then
                String.fromInt (secs // 3600) ++ "h ago"

            else
                String.fromInt (secs // 86400) ++ "d ago"


monthName : Month -> String
monthName m =
    case m of
        Jan ->
            "Jan"

        Feb ->
            "Feb"

        Mar ->
            "Mar"

        Apr ->
            "Apr"

        May ->
            "May"

        Jun ->
            "Jun"

        Jul ->
            "Jul"

        Aug ->
            "Aug"

        Sep ->
            "Sep"

        Oct ->
            "Oct"

        Nov ->
            "Nov"

        Dec ->
            "Dec"


monthNumberName : Int -> String
monthNumberName n =
    case n of
        1 ->
            "Jan"

        2 ->
            "Feb"

        3 ->
            "Mar"

        4 ->
            "Apr"

        5 ->
            "May"

        6 ->
            "Jun"

        7 ->
            "Jul"

        8 ->
            "Aug"

        9 ->
            "Sep"

        10 ->
            "Oct"

        11 ->
            "Nov"

        _ ->
            "Dec"


weekdayName : Int -> String
weekdayName n =
    case modBy 7 n of
        0 ->
            "Sun"

        1 ->
            "Mon"

        2 ->
            "Tue"

        3 ->
            "Wed"

        4 ->
            "Thu"

        5 ->
            "Fri"

        _ ->
            "Sat"


{-| The local wall-clock time, e.g. "Dec 6, 2026, 11:28 AM".
-}
absolute : Time.Zone -> String -> String
absolute zone stamp =
    case parseTime stamp of
        Nothing ->
            stamp

        Just t ->
            let
                p =
                    Time.millisToPosix t

                h =
                    Time.toHour zone p

                h12 =
                    if modBy 12 h == 0 then
                        12

                    else
                        modBy 12 h
            in
            monthName (Time.toMonth zone p)
                ++ " "
                ++ String.fromInt (Time.toDay zone p)
                ++ ", "
                ++ String.fromInt (Time.toYear zone p)
                ++ ", "
                ++ String.fromInt h12
                ++ ":"
                ++ pad2 (Time.toMinute zone p)
                ++ (if h < 12 then
                        " AM"

                    else
                        " PM"
                   )


{-| A UTC calendar day (YYYY-MM-DD) as written, never shifted by the local
zone: "Sat, Dec 5", with the year when it isn't this one.
-}
day : Time.Posix -> String -> String
day now date =
    case List.map String.toInt (String.split "-" date) of
        [ Just y, Just m, Just d ] ->
            let
                days =
                    daysFromCivil y m d

                ( thisYear, _, _ ) =
                    civilFromDays (Time.posixToMillis now // 86400000)
            in
            weekdayName (days + 4)
                ++ ", "
                ++ monthNumberName m
                ++ " "
                ++ String.fromInt d
                ++ (if y == thisYear then
                        ""

                    else
                        ", " ++ String.fromInt y
                   )

        _ ->
            date


bytes : Float -> String
bytes n =
    let
        go value units =
            case units of
                [ u ] ->
                    ( value, u )

                u :: rest ->
                    if value >= 1024 then
                        go (value / 1024) rest

                    else
                        ( value, u )

                [] ->
                    ( value, "B" )

        ( v, unit ) =
            go n [ "B", "KB", "MB", "GB", "TB" ]
    in
    if unit == "B" then
        String.fromInt (round v) ++ " B"

    else
        oneDecimal v ++ " " ++ unit


oneDecimal : Float -> String
oneDecimal v =
    let
        tenths =
            round (v * 10)
    in
    String.fromInt (tenths // 10) ++ "." ++ String.fromInt (modBy 10 tenths)


{-| Seconds between two stamps, as "42s" or "3m 5s".
-}
duration : String -> String -> Maybe String
duration from to =
    case ( parseTime from, parseTime to ) of
        ( Just a, Just b ) ->
            let
                secs =
                    max 0 (round (toFloat (b - a) / 1000))
            in
            Just
                (if secs < 60 then
                    String.fromInt secs ++ "s"

                 else
                    String.fromInt (secs // 60) ++ "m " ++ String.fromInt (modBy 60 secs) ++ "s"
                )

        _ ->
            Nothing


uptime : Int -> String
uptime secs =
    let
        d =
            secs // 86400

        h =
            modBy 86400 secs // 3600

        m =
            modBy 3600 secs // 60
    in
    if d > 0 then
        "up " ++ String.fromInt d ++ "d " ++ String.fromInt h ++ "h"

    else if h > 0 then
        "up " ++ String.fromInt h ++ "h " ++ String.fromInt m ++ "m"

    else
        "up " ++ String.fromInt m ++ "m"


shortSha : String -> String
shortSha =
    String.left 7


host : String -> String
host url =
    if String.startsWith "https://" url then
        String.dropLeft 8 url

    else if String.startsWith "http://" url then
        String.dropLeft 7 url

    else
        url


{-| "1 app", "3 apps".
-}
plural : Int -> String -> String -> String
plural n one many =
    String.fromInt n
        ++ " "
        ++ (if n == 1 then
                one

            else
                many
           )
