module Beacon exposing (mark, view)

{-| The lighthouse. `mark` is the small one in the top bar; `view` is the
dashboard's hero, whose lamp sweeps a beam while everything is fine,
flashes red when something is down, and sits dark while loading. The
motion is CSS (`.beacon` in app.css) and stops under reduced motion.
-}

import Html exposing (Html)
import Html.Attributes exposing (attribute)
import Svg exposing (Svg)
import Svg.Attributes as A


tower : List (Svg msg)
tower =
    [ Svg.polygon [ A.points "30,94 70,94 62,86 38,86", A.class "lh-rock" ] []
    , Svg.polygon [ A.points "40,86 60,86 56,38 44,38", A.class "lh-tower" ] []
    , Svg.polygon [ A.points "42.6,68 57.4,68 56.4,56 43.6,56", A.class "lh-stripe" ] []
    , Svg.rect [ A.x "41", A.y "34", A.width "18", A.height "4", A.rx "1", A.class "lh-gallery" ] []
    , Svg.rect [ A.x "44", A.y "24", A.width "12", A.height "10", A.rx "1.5", A.class "lh-lamp" ] []
    , Svg.polygon [ A.points "42,24 58,24 50,15", A.class "lh-roof" ] []
    ]


mark : Html msg
mark =
    Svg.svg [ A.class "brand-mark", A.viewBox "0 0 100 100", attribute "aria-hidden" "true" ]
        (Svg.polygon [ A.points "56,27 96,12 96,40", A.class "lh-ray" ] [] :: tower)


view : String -> Html msg
view tone =
    Svg.svg [ A.class ("beacon " ++ tone), A.viewBox "0 0 100 100", attribute "aria-hidden" "true" ]
        ([ Svg.defs []
            [ Svg.radialGradient [ A.id "beacon-glow" ]
                [ Svg.stop [ A.offset "0%", A.class "glow-in" ] []
                , Svg.stop [ A.offset "100%", A.class "glow-out" ] []
                ]
            ]
         , Svg.circle [ A.cx "50", A.cy "29", A.r "34", A.fill "url(#beacon-glow)", A.class "beacon-halo" ] []
         , Svg.g [ A.class "beacon-beam" ]
            [ Svg.polygon [ A.points "50,29 -40,6 -40,52", A.class "lh-ray" ] []
            , Svg.polygon [ A.points "50,29 140,6 140,52", A.class "lh-ray" ] []
            ]
         ]
            ++ tower
        )
