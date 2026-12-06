module Route exposing (AppTab(..), Route(..), appTabFromString, appTabHref, fromUrl, key, tabs)

import Url exposing (Url)
import Url.Parser as P exposing ((</>), (<?>))
import Url.Parser.Query as Q


type AppTab
    = Overview
    | Deploys
    | Logs
    | Backups
    | Settings


type Route
    = Dashboard
    | App String AppTab
    | Deploy String String
    | BackupsPage
    | Health
    | SettingsPage
    | NotFound


tabs : List ( AppTab, String, String )
tabs =
    [ ( Overview, "overview", "Overview" )
    , ( Deploys, "deploys", "Deploys" )
    , ( Logs, "logs", "Logs" )
    , ( Backups, "backups", "Backups" )
    , ( Settings, "settings", "Settings" )
    ]


appTabFromString : Maybe String -> AppTab
appTabFromString s =
    tabs
        |> List.filter (\( _, slug, _ ) -> Just slug == s)
        |> List.head
        |> Maybe.map (\( t, _, _ ) -> t)
        |> Maybe.withDefault Overview


appTabHref : String -> AppTab -> String
appTabHref name tab =
    let
        slug =
            tabs
                |> List.filter (\( t, _, _ ) -> t == tab)
                |> List.head
                |> Maybe.map (\( _, s, _ ) -> s)
                |> Maybe.withDefault "overview"
    in
    "/apps/"
        ++ Url.percentEncode name
        ++ (if tab == Overview then
                ""

            else
                "?tab=" ++ slug
           )


segment : P.Parser (String -> a) a
segment =
    P.map (\s -> Url.percentDecode s |> Maybe.withDefault s) P.string


parser : P.Parser (Route -> a) a
parser =
    P.oneOf
        [ P.map Dashboard P.top
        , P.map (\n t -> App n (appTabFromString t)) (P.s "apps" </> segment <?> Q.string "tab")
        , P.map Deploy (P.s "apps" </> segment </> P.s "deploys" </> segment)
        , P.map BackupsPage (P.s "backups")
        , P.map Health (P.s "health")
        , P.map SettingsPage (P.s "settings")
        ]


fromUrl : Url -> Route
fromUrl url =
    Maybe.withDefault NotFound (P.parse parser url)


{-| The cache key for a page: an app's tabs share one.
-}
key : Route -> String
key route =
    case route of
        Dashboard ->
            "/"

        App n _ ->
            "/apps/" ++ n

        Deploy n d ->
            "/apps/" ++ n ++ "/deploys/" ++ d

        BackupsPage ->
            "/backups"

        Health ->
            "/health"

        SettingsPage ->
            "/settings"

        NotFound ->
            "404"
