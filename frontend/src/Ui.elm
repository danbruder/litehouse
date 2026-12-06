module Ui exposing
    ( Confirm
    , btn
    , card
    , chip
    , confirm
    , copyButton
    , empty
    , errorNote
    , fact
    , facts
    , hint
    , iconBtn
    , iconLink
    , none
    , pageHead
    , section
    , skeleton
    , skeletonRows
    , stagger
    , statusChip
    , statusDot
    , statusIcon
    , statusTone
    , time
    , vars
    , viewIf
    )

{-| The shared pieces of every page. Their CSS lives in `src/ui/app.css`.
-}

import Api
import Format
import Html exposing (Attribute, Html, a, button, div, h1, h2, p, span, text)
import Html.Attributes exposing (attribute, class, classList, disabled, href, title, type_)
import Html.Events exposing (onClick)
import Icon
import Page exposing (Ctx)


none : Html msg
none =
    text ""


viewIf : Bool -> Html msg -> Html msg
viewIf ok html =
    if ok then
        html

    else
        none


{-| Inline styles, custom properties included, as one `style` attribute
(Elm's `style` can't set `--vars`).
-}
vars : List ( String, String ) -> Attribute msg
vars pairs =
    attribute "style" (String.join ";" (List.map (\( k, v ) -> k ++ ":" ++ v) pairs))


{-| Index for a staggered entrance (`animation-delay` reads `--i`).
-}
stagger : Int -> Attribute msg
stagger n =
    vars [ ( "--i", String.fromInt (min n 12) ) ]



-- LAYOUT


pageHead :
    { back : Maybe ( String, String )
    , title : List (Html msg)
    , meta : List (Html msg)
    , actions : List (Html msg)
    }
    -> Html msg
pageHead o =
    div [ class "page-head" ]
        [ case o.back of
            Just ( to, label ) ->
                a [ class "back", href to ] [ Icon.viewSized 16 Icon.back, text label ]

            Nothing ->
                none
        , div [ class "page-head-row" ]
            [ div [ class "page-head-main" ]
                [ h1 [ class "page-title" ] o.title
                , if List.isEmpty o.meta then
                    none

                  else
                    div [ class "page-meta" ] o.meta
                ]
            , if List.isEmpty o.actions then
                none

              else
                div [ class "page-actions" ] o.actions
            ]
        ]


{-| A titled card. `flush` cards hold edge-to-edge rows.
-}
section : { title : String, action : Maybe (Html msg), flush : Bool } -> List (Html msg) -> Html msg
section o body =
    Html.section [ class "block" ]
        [ div [ class "block-head" ]
            [ h2 [] [ text o.title ]
            , Maybe.withDefault none o.action
            ]
        , div [ classList [ ( "card", True ), ( "flush", o.flush ) ] ] body
        ]


card : List (Attribute msg) -> List (Html msg) -> Html msg
card attrs =
    div (class "card" :: attrs)


facts : List (Html msg) -> Html msg
facts =
    Html.dl [ class "facts" ]


fact : String -> List (Html msg) -> Html msg
fact label value =
    div [ class "fact" ] [ Html.dt [] [ text label ], Html.dd [] value ]


hint : List (Html msg) -> Html msg
hint =
    p [ class "hint" ]


empty : String -> Html msg
empty message =
    p [ class "empty" ] [ text message ]


skeleton : String -> Html msg
skeleton height =
    div [ class "skeleton", vars [ ( "height", height ) ], attribute "aria-hidden" "true" ] []


skeletonRows : Int -> Html msg
skeletonRows n =
    div [ class "skeleton-rows", attribute "aria-label" "Loading" ]
        (List.map (\i -> div [ class "skeleton-row", stagger i ] [ skeleton "14px", skeleton "10px" ]) (List.range 0 (n - 1)))


errorNote : String -> Api.Error -> Maybe msg -> Html msg
errorNote what err retry =
    div [ class "error-note", attribute "role" "alert" ]
        [ Icon.viewSized 18 Icon.alert
        , div [ class "grow" ]
            [ p [ class "strong" ] [ text ("Couldn't load " ++ what) ]
            , p [ class "small" ] [ text (Api.errorText err) ]
            ]
        , case retry of
            Just msg ->
                button [ class "btn btn-ghost btn-sm", type_ "button", onClick msg ] [ text "Retry" ]

            Nothing ->
                none
        ]



-- STATUS


{-| How a container or deploy state reads: good, busy, bad or idle.
-}
statusTone : String -> String
statusTone state =
    case state of
        "running" ->
            "good"

        "succeeded" ->
            "good"

        "failed" ->
            "bad"

        "crashed" ->
            "bad"

        "in_progress" ->
            "busy"

        "starting" ->
            "busy"

        "stopping" ->
            "busy"

        "building" ->
            "busy"

        "pending" ->
            "busy"

        _ ->
            "idle"


statusLabel : String -> String
statusLabel state =
    case state of
        "in_progress" ->
            "deploying"

        _ ->
            String.replace "_" " " state


statusDot : String -> Html msg
statusDot state =
    span [ class ("dot " ++ statusTone state), attribute "aria-hidden" "true" ] []


statusChip : String -> Html msg
statusChip state =
    span [ class ("chip " ++ statusTone state) ] [ statusDot state, text (statusLabel state) ]


chip : String -> String -> Html msg
chip tone label =
    span [ class ("chip " ++ tone) ] [ text label ]


statusIcon : Int -> Api.CheckStatus -> Html msg
statusIcon size status =
    let
        ( tone, icon, label ) =
            case status of
                Api.Ok_ ->
                    ( "good", Icon.checkCircle, "ok" )

                Api.Warn ->
                    ( "warn", Icon.alert, "warning" )

                Api.Fail ->
                    ( "bad", Icon.xCircle, "failing" )

                Api.Unknown ->
                    ( "idle", Icon.help, "not checked" )
    in
    span [ class ("status-icon " ++ tone), attribute "role" "img", attribute "aria-label" label ]
        [ Icon.viewSized size icon ]


{-| A relative time with the exact local moment on hover.
-}
time : Ctx -> String -> Html msg
time ctx stamp =
    Html.time [ title (Format.absolute ctx.zone stamp), attribute "datetime" stamp ]
        [ text (Format.relative ctx.now stamp) ]



-- BUTTONS


{-| A button: `kind` is one or more of primary, ghost, outline, danger,
sm, wide.
-}
btn : String -> { onPress : msg, busy : Bool, disabled : Bool } -> List (Html msg) -> Html msg
btn kind o content =
    button
        [ class ("btn " ++ String.join " " (List.map ((++) "btn-") (String.words kind)))
        , classList [ ( "busy", o.busy ) ]
        , type_ "button"
        , onClick o.onPress
        , disabled (o.disabled || o.busy)
        ]
        content


iconBtn : String -> msg -> Icon.Icon -> Html msg
iconBtn label msg icon =
    button [ class "icon-btn", type_ "button", onClick msg, attribute "aria-label" label, title label ]
        [ Icon.view icon ]


iconLink : String -> String -> Icon.Icon -> Html msg
iconLink label url icon =
    a
        [ class "icon-btn"
        , href url
        , Html.Attributes.target "_blank"
        , Html.Attributes.rel "noopener noreferrer"
        , attribute "aria-label" label
        , title label
        ]
        [ Icon.view icon ]


copyButton : String -> msg -> Html msg
copyButton label msg =
    button [ class "icon-btn sm", type_ "button", onClick msg, attribute "aria-label" ("Copy " ++ label), title ("Copy " ++ label) ]
        [ Icon.viewSized 15 Icon.copy ]


{-| A two-tap button for things that are hard to undo: the first tap arms
it (it turns red and asks again), the second does it. Pages keep which one
is armed and disarm it after a few seconds.
-}
type alias Confirm msg =
    { armed : Maybe String
    , key : String
    , arm : Maybe String -> msg
    , onConfirm : msg
    , label : List (Html msg)
    , confirmLabel : String
    , kind : String
    , disabled : Bool
    , ariaLabel : Maybe String
    }


confirm : Confirm msg -> Html msg
confirm o =
    let
        isArmed =
            o.armed == Just o.key
    in
    button
        ([ class ("btn confirm " ++ String.join " " (List.map ((++) "btn-") (String.words o.kind)))
         , classList [ ( "armed", isArmed ) ]
         , type_ "button"
         , disabled o.disabled
         , onClick
            (if isArmed then
                o.onConfirm

             else
                o.arm (Just o.key)
            )
         ]
            ++ (case ( isArmed, o.ariaLabel ) of
                    ( False, Just l ) ->
                        [ attribute "aria-label" l, title l ]

                    _ ->
                        []
               )
        )
        (if isArmed then
            [ span [ class "confirm-label" ] [ text o.confirmLabel ] ]

         else
            o.label
        )


