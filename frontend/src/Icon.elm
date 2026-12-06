module Icon exposing
    ( Icon
    , alert
    , apps
    , arrowDown
    , back
    , backups
    , check
    , checkCircle
    , chevronDown
    , chevronRight
    , copy
    , deploy
    , download
    , external
    , eye
    , eyeOff
    , health
    , help
    , history
    , logOut
    , moon
    , pause
    , play
    , plus
    , restart
    , search
    , settings
    , stop
    , sun
    , trash
    , user
    , view
    , viewSized
    , wrap
    , x
    , xCircle
    )

{-| Line icons on a 24px grid (shapes after Lucide, ISC licensed), drawn
with `currentColor` so they take the text color around them.
-}

import Html exposing (Html)
import Html.Attributes
import Svg exposing (Svg)
import Svg.Attributes as A


type Shape
    = P String
    | C Float Float Float
    | R Float Float Float Float Float
    | E Float Float Float Float


type Icon
    = Icon (List Shape)


view : Icon -> Html msg
view =
    viewSized 18


viewSized : Int -> Icon -> Html msg
viewSized size (Icon shapes) =
    Svg.svg
        [ A.class "ico"
        , A.width (String.fromInt size)
        , A.height (String.fromInt size)
        , A.viewBox "0 0 24 24"
        , A.fill "none"
        , A.stroke "currentColor"
        , A.strokeWidth "2"
        , A.strokeLinecap "round"
        , A.strokeLinejoin "round"
        , Html.Attributes.attribute "aria-hidden" "true"
        ]
        (List.map shape shapes)


shape : Shape -> Svg msg
shape s =
    case s of
        P d ->
            Svg.path [ A.d d ] []

        C cx cy r ->
            Svg.circle [ A.cx (f cx), A.cy (f cy), A.r (f r) ] []

        R x_ y w h rx ->
            Svg.rect [ A.x (f x_), A.y (f y), A.width (f w), A.height (f h), A.rx (f rx) ] []

        E cx cy rx ry ->
            Svg.ellipse [ A.cx (f cx), A.cy (f cy), A.rx (f rx), A.ry (f ry) ] []


f : Float -> String
f =
    String.fromFloat


apps : Icon
apps =
    Icon
        [ P "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"
        , P "m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"
        , P "m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"
        ]


backups : Icon
backups =
    Icon [ E 12 5 9 3, P "M3 5v14a9 3 0 0 0 18 0V5", P "M3 12a9 3 0 0 0 18 0" ]


health : Icon
health =
    Icon
        [ P "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
        , P "m9 12 2 2 4-4"
        ]


settings : Icon
settings =
    Icon
        [ P "M21 4h-7"
        , P "M10 4H3"
        , P "M21 12h-9"
        , P "M8 12H3"
        , P "M21 20h-5"
        , P "M12 20H3"
        , P "M14 2v4"
        , P "M8 10v4"
        , P "M16 18v4"
        ]


sun : Icon
sun =
    Icon
        [ C 12 12 4
        , P "M12 2v2"
        , P "M12 20v2"
        , P "m4.93 4.93 1.41 1.41"
        , P "m17.66 17.66 1.41 1.41"
        , P "M2 12h2"
        , P "M20 12h2"
        , P "m6.34 17.66-1.41 1.41"
        , P "m19.07 4.93-1.41 1.41"
        ]


moon : Icon
moon =
    Icon [ P "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" ]


logOut : Icon
logOut =
    Icon [ P "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", P "m16 17 5-5-5-5", P "M21 12H9" ]


user : Icon
user =
    Icon [ P "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2", C 12 7 4 ]


external : Icon
external =
    Icon [ P "M15 3h6v6", P "M10 14 21 3", P "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" ]


chevronRight : Icon
chevronRight =
    Icon [ P "m9 18 6-6-6-6" ]


chevronDown : Icon
chevronDown =
    Icon [ P "m6 9 6 6 6-6" ]


back : Icon
back =
    Icon [ P "m15 18-6-6 6-6" ]


play : Icon
play =
    Icon [ P "M6 3.5v17a.5.5 0 0 0 .77.42l13-8.5a.5.5 0 0 0 0-.84l-13-8.5A.5.5 0 0 0 6 3.5Z" ]


stop : Icon
stop =
    Icon [ R 4 4 16 16 2 ]


pause : Icon
pause =
    Icon [ R 14 4 4 16 1, R 6 4 4 16 1 ]


restart : Icon
restart =
    Icon [ P "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", P "M21 3v5h-5" ]


deploy : Icon
deploy =
    Icon [ P "M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24", P "M12 12v9", P "m16 16-4-4-4 4" ]


plus : Icon
plus =
    Icon [ P "M5 12h14", P "M12 5v14" ]


trash : Icon
trash =
    Icon [ P "M3 6h18", P "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", P "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" ]


x : Icon
x =
    Icon [ P "M18 6 6 18", P "m6 6 12 12" ]


check : Icon
check =
    Icon [ P "M20 6 9 17l-5-5" ]


eye : Icon
eye =
    Icon [ P "M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z", C 12 12 3 ]


eyeOff : Icon
eyeOff =
    Icon
        [ P "M9.88 9.88a3 3 0 1 0 4.24 4.24"
        , P "M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"
        , P "M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"
        , P "m2 2 20 20"
        ]


copy : Icon
copy =
    Icon [ R 8 8 14 14 2, P "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" ]


download : Icon
download =
    Icon [ P "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", P "m7 10 5 5 5-5", P "M12 15V3" ]


search : Icon
search =
    Icon [ C 11 11 8, P "m21 21-4.3-4.3" ]


wrap : Icon
wrap =
    Icon [ P "M3 6h18", P "M3 12h15a3 3 0 1 1 0 6h-4", P "m16 16-2 2 2 2", P "M3 18h7" ]


arrowDown : Icon
arrowDown =
    Icon [ P "M12 5v14", P "m19 12-7 7-7-7" ]


history : Icon
history =
    Icon [ P "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", P "M3 3v5h5", P "M12 7v5l4 2" ]


checkCircle : Icon
checkCircle =
    Icon [ C 12 12 10, P "m9 12 2 2 4-4" ]


xCircle : Icon
xCircle =
    Icon [ C 12 12 10, P "m15 9-6 6", P "m9 9 6 6" ]


alert : Icon
alert =
    Icon [ P "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3", P "M12 9v4", P "M12 17h.01" ]


help : Icon
help =
    Icon [ C 12 12 10, P "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3", P "M12 17h.01" ]
