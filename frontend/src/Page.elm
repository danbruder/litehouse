module Page exposing (Ctx, Out(..), Remote(..), Tone(..), fail, fromResult, loaded, map, toMaybe)

{-| What every page shares with the frame in `Main`.
-}

import Api
import Time


{-| Read-only context every view gets: the clock (for "5m ago"), the
browser's zone (for wall-clock times), the page's origin (for the MCP URL)
and who is signed in.
-}
type alias Ctx =
    { now : Time.Posix
    , zone : Time.Zone
    , origin : String
    , me : Maybe Api.Me
    }


type Tone
    = Good
    | Bad


{-| What a page tells the frame after an update.
-}
type Out
    = Quiet
    | Toast Tone String (Maybe String)
    | Go String
    | Copy String String
    | Failed Api.Error
    | Batch (List Out)


{-| A failed call: signed out goes to the login page, anything else is a
red toast headed with what we were doing.
-}
fail : String -> Api.Error -> Out
fail doing err =
    case err of
        Api.Unauthorized ->
            Failed err

        _ ->
            Toast Bad doing (Just (Api.errorText err))


type Remote a
    = Loading
    | Got a
    | Broken Api.Error


fromResult : Result Api.Error a -> Remote a
fromResult r =
    case r of
        Ok a ->
            Got a

        Err e ->
            Broken e


toMaybe : Remote a -> Maybe a
toMaybe r =
    case r of
        Got a ->
            Just a

        _ ->
            Nothing


map : (a -> b) -> Remote a -> Remote b
map f r =
    case r of
        Got a ->
            Got (f a)

        Loading ->
            Loading

        Broken e ->
            Broken e


{-| A background refresh's answer: new data replaces old, but a failed
refresh keeps what's on screen rather than blanking the page. The `Out`
sends the browser to /login when the session is gone.
-}
loaded : Remote a -> Result Api.Error a -> ( Remote a, Out )
loaded old r =
    case ( r, old ) of
        ( Ok a, _ ) ->
            ( Got a, Quiet )

        ( Err Api.Unauthorized, _ ) ->
            ( old, Failed Api.Unauthorized )

        ( Err _, Got a ) ->
            ( Got a, Quiet )

        ( Err e, _ ) ->
            ( Broken e, Quiet )
