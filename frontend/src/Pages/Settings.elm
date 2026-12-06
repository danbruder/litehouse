module Pages.Settings exposing (Model, Msg, init, refresh, update, view)

{-| `/settings`: the server, who can sign in, connecting Claude, and the S3
and GHCR credentials. Secrets are write-only: the server redacts them and
nothing here ever shows one back.
-}

import Api
import Format
import Html exposing (Html, a, button, code, div, form, input, label, li, p, span, strong, text, ul)
import Html.Attributes exposing (attribute, autocomplete, class, classList, disabled, href, placeholder, required, spellcheck, type_, value)
import Html.Events exposing (onClick, onInput, onSubmit)
import Icon
import Json.Encode as E
import Page exposing (Ctx, Out(..), Remote(..), Tone(..))
import Process
import Task
import Ui


type alias Model =
    { info : Remote Api.ServerInfo
    , users : Remote (List Api.User)
    , newUser : String
    , newPassword : String
    , addingUser : Bool
    , savingUser : Bool
    , currentPw : String
    , nextPw : String
    , changingPw : Bool
    , savingPw : Bool
    , mcp : Remote (List Api.McpConnection)
    , moreSetups : Bool
    , s3 : Remote (Maybe Api.S3Config)
    , editingS3 : Bool
    , s3Form : Api.S3Input
    , savingS3 : Bool
    , ghcr : Remote Api.GhcrConfig
    , ghcrToken : String
    , savingGhcr : Bool
    , armed : Maybe String
    }


type S3Field
    = AccessKey
    | Secret
    | Bucket
    | Region
    | Endpoint
    | Prefix


type Msg
    = GotInfo (Result Api.Error Api.ServerInfo)
    | GotUsers (Result Api.Error (List Api.User))
    | GotMcp (Result Api.Error (List Api.McpConnection))
    | GotS3 (Result Api.Error (Maybe Api.S3Config))
    | GotGhcr (Result Api.Error Api.GhcrConfig)
    | Arm (Maybe String)
    | Disarm String
    | CopyText String String
      -- accounts
    | ShowAddUser Bool
    | NewUser String
    | NewPassword String
    | AddUser
    | UserAdded String (Result Api.Error ())
    | DeleteUser Api.User
    | UserDeleted String (Result Api.Error ())
    | ShowChangePw Bool
    | CurrentPw String
    | NextPw String
    | ChangePw String
    | PwChanged (Result Api.Error ())
      -- mcp
    | ToggleMore
    | Revoke String
    | Revoked (Result Api.Error ())
      -- s3
    | EditS3 Bool
    | S3Input S3Field String
    | SaveS3
    | S3Saved (Result Api.Error ())
    | RemoveS3
    | S3Removed (Result Api.Error ())
      -- ghcr
    | GhcrToken String
    | SaveGhcr
    | GhcrSaved (Result Api.Error ())
    | RemoveGhcr
    | GhcrRemoved (Result Api.Error ())


blankS3 : Api.S3Input
blankS3 =
    { accessKeyId = "", secretAccessKey = "", bucket = "", region = "", endpoint = "", pathPrefix = "" }


init : ( Model, Cmd Msg )
init =
    let
        m =
            { info = Loading
            , users = Loading
            , newUser = ""
            , newPassword = ""
            , addingUser = False
            , savingUser = False
            , currentPw = ""
            , nextPw = ""
            , changingPw = False
            , savingPw = False
            , mcp = Loading
            , moreSetups = False
            , s3 = Loading
            , editingS3 = False
            , s3Form = blankS3
            , savingS3 = False
            , ghcr = Loading
            , ghcrToken = ""
            , savingGhcr = False
            , armed = Nothing
            }
    in
    ( m, refresh m )


refresh : Model -> Cmd Msg
refresh _ =
    Cmd.batch
        [ Api.serverInfo GotInfo
        , Api.users GotUsers
        , Api.mcpConnections GotMcp
        , Api.s3Config GotS3
        , Api.ghcrConfig GotGhcr
        ]


loaded : Remote a -> Result Api.Error a -> (Remote a -> Model) -> ( Model, Cmd Msg, Out )
loaded old r set =
    let
        ( v, out ) =
            Page.loaded old r
    in
    ( set v, Cmd.none, out )


done : Model -> String -> Cmd Msg -> String -> Result Api.Error () -> ( Model, Cmd Msg, Out )
done model ok reload failing r =
    case r of
        Ok () ->
            ( model, reload, Toast Good ok Nothing )

        Err e ->
            ( model, Cmd.none, Page.fail failing e )


update : Ctx -> Msg -> Model -> ( Model, Cmd Msg, Out )
update _ msg model =
    case msg of
        GotInfo r ->
            loaded model.info r (\v -> { model | info = v })

        GotUsers r ->
            loaded model.users r (\v -> { model | users = v })

        GotMcp r ->
            loaded model.mcp r (\v -> { model | mcp = v })

        GotS3 r ->
            loaded model.s3 r (\v -> { model | s3 = v })

        GotGhcr r ->
            loaded model.ghcr r (\v -> { model | ghcr = v })

        Arm a ->
            ( { model | armed = a }
            , case a of
                Just k ->
                    Process.sleep 4000 |> Task.perform (\_ -> Disarm k)

                Nothing ->
                    Cmd.none
            , Quiet
            )

        Disarm k ->
            ( if model.armed == Just k then
                { model | armed = Nothing }

              else
                model
            , Cmd.none
            , Quiet
            )

        CopyText t label ->
            ( model, Cmd.none, Copy t label )

        -- accounts
        ShowAddUser b ->
            ( { model | addingUser = b, newUser = "", newPassword = "" }, Cmd.none, Quiet )

        NewUser s ->
            ( { model | newUser = s }, Cmd.none, Quiet )

        NewPassword s ->
            ( { model | newPassword = s }, Cmd.none, Quiet )

        AddUser ->
            let
                u =
                    String.trim model.newUser
            in
            if u == "" || String.length model.newPassword < 10 then
                ( model, Cmd.none, Toast Bad "Check the form" (Just "Pick a username and a password of at least 10 characters.") )

            else
                ( { model | savingUser = True }, Api.addUser u model.newPassword (UserAdded u), Quiet )

        UserAdded u r ->
            let
                m =
                    { model | savingUser = False }
            in
            case r of
                Ok () ->
                    ( { m | addingUser = False, newUser = "", newPassword = "" }
                    , Api.users GotUsers
                    , Toast Good ("Added " ++ u) (Just "They can sign in now.")
                    )

                Err e ->
                    ( m, Cmd.none, Page.fail "Couldn't add account" e )

        DeleteUser u ->
            ( { model | armed = Nothing }, Api.deleteUser u.id (UserDeleted u.username), Quiet )

        UserDeleted name r ->
            done model ("Removed " ++ name) (Api.users GotUsers) "Couldn't remove account" r

        ShowChangePw b ->
            ( { model | changingPw = b, currentPw = "", nextPw = "" }, Cmd.none, Quiet )

        CurrentPw s ->
            ( { model | currentPw = s }, Cmd.none, Quiet )

        NextPw s ->
            ( { model | nextPw = s }, Cmd.none, Quiet )

        ChangePw id ->
            if String.length model.nextPw < 10 then
                ( model, Cmd.none, Toast Bad "Too short" (Just "Use at least 10 characters.") )

            else
                ( { model | savingPw = True }, Api.changePassword id model.nextPw (Just model.currentPw) PwChanged, Quiet )

        PwChanged r ->
            let
                m =
                    { model | savingPw = False }
            in
            case r of
                Ok () ->
                    ( { m | changingPw = False, currentPw = "", nextPw = "" }, Cmd.none, Toast Good "Password changed" (Just "Your other devices were signed out.") )

                Err e ->
                    ( m, Cmd.none, Page.fail "Couldn't change password" e )

        -- mcp
        ToggleMore ->
            ( { model | moreSetups = not model.moreSetups }, Cmd.none, Quiet )

        Revoke id ->
            ( { model | armed = Nothing }, Api.revokeMcp id Revoked, Quiet )

        Revoked r ->
            done model "Connection revoked" (Api.mcpConnections GotMcp) "Couldn't revoke connection" r

        -- s3
        EditS3 b ->
            ( { model | editingS3 = b, s3Form = blankS3 }, Cmd.none, Quiet )

        S3Input field v ->
            let
                f =
                    model.s3Form

                f2 =
                    case field of
                        AccessKey ->
                            { f | accessKeyId = v }

                        Secret ->
                            { f | secretAccessKey = v }

                        Bucket ->
                            { f | bucket = v }

                        Region ->
                            { f | region = v }

                        Endpoint ->
                            { f | endpoint = v }

                        Prefix ->
                            { f | pathPrefix = v }
            in
            ( { model | s3Form = f2 }, Cmd.none, Quiet )

        SaveS3 ->
            ( { model | savingS3 = True }, Api.setS3 model.s3Form S3Saved, Quiet )

        S3Saved r ->
            let
                m =
                    { model | savingS3 = False }
            in
            case r of
                Ok () ->
                    ( { m | editingS3 = False, s3Form = blankS3 }, Api.s3Config GotS3, Toast Good "S3 configuration saved" Nothing )

                Err e ->
                    ( m, Cmd.none, Page.fail "Couldn't save S3 configuration" e )

        RemoveS3 ->
            ( { model | armed = Nothing }, Api.deleteS3 S3Removed, Quiet )

        S3Removed r ->
            done model "S3 configuration removed" (Api.s3Config GotS3) "Couldn't remove S3 configuration" r
                |> (\( m, c, o ) ->
                        case o of
                            Toast Good t _ ->
                                ( m, c, Toast Good t (Just "Backups stop until it's set again.") )

                            _ ->
                                ( m, c, o )
                   )

        -- ghcr
        GhcrToken s ->
            ( { model | ghcrToken = s }, Cmd.none, Quiet )

        SaveGhcr ->
            if String.trim model.ghcrToken == "" then
                ( model, Cmd.none, Quiet )

            else
                ( { model | savingGhcr = True }, Api.setGhcr (String.trim model.ghcrToken) GhcrSaved, Quiet )

        GhcrSaved r ->
            let
                m =
                    { model | savingGhcr = False }
            in
            case r of
                Ok () ->
                    ( { m | ghcrToken = "" }, Api.ghcrConfig GotGhcr, Toast Good "GHCR token saved" Nothing )

                Err e ->
                    ( m, Cmd.none, Page.fail "Couldn't save GHCR token" e )

        RemoveGhcr ->
            ( { model | armed = Nothing }, Api.deleteGhcr GhcrRemoved, Quiet )

        GhcrRemoved r ->
            done model "GHCR token removed" (Api.ghcrConfig GotGhcr) "Couldn't remove GHCR token" r



-- VIEW


view : Ctx -> Model -> Html Msg
view ctx model =
    div [ class "page" ]
        [ Ui.pageHead { back = Nothing, title = [ text "Settings" ], meta = [], actions = [] }
        , serverSection model
        , accountsSection ctx model
        , mcpSection ctx model
        , s3Section model
        , ghcrSection model
        , Ui.section { title = "Maintenance", action = Nothing, flush = False }
            [ p [ class "lede muted" ]
                [ text "Every running app is restarted once a night at 3am US Eastern. Opt one out with "
                , code [] [ text "lh env <app> LITEHOUSE_SKIP_NIGHTLY_RESTART true" ]
                , text "."
                ]
            , p [ class "lede muted" ]
                [ text "Disaster recovery stays a CLI operation on purpose: "
                , code [] [ text "lh restore --yes" ]
                , text " rebuilds every app from GHCR + S3 and isn't something to trigger from a browser by accident."
                ]
            ]
        ]


serverSection : Model -> Html Msg
serverSection model =
    Ui.section { title = "Server", action = Nothing, flush = False }
        [ case model.info of
            Loading ->
                Ui.skeletonRows 3

            Broken e ->
                Ui.errorNote "server info" e Nothing

            Got i ->
                Ui.facts
                    (List.filterMap identity
                        [ Just
                            (Ui.fact "Version"
                                [ text ("v" ++ i.version)
                                , Ui.viewIf i.localDev (span [ class "muted" ] [ text " · local dev" ])
                                ]
                            )
                        , Just
                            (Ui.fact "Domain"
                                [ case i.domain of
                                    Just d ->
                                        span [ class "break" ] [ text ("*." ++ d) ]

                                    Nothing ->
                                        span [ class "muted" ] [ text "not configured" ]
                                ]
                            )
                        , i.adminHost |> Maybe.map (\h -> Ui.fact "Admin host" [ span [ class "break" ] [ text h ] ])
                        , Just
                            (Ui.fact "Docker"
                                [ text (Maybe.withDefault "unknown" i.dockerVersion)
                                , case i.platform of
                                    Just p ->
                                        span [ class "muted" ] [ text (" · " ++ p) ]

                                    Nothing ->
                                        Ui.none
                                ]
                            )
                        , Just (Ui.fact "Apps" [ text (String.fromInt i.appsRunning ++ " running of " ++ String.fromInt i.appsTotal) ])
                        ]
                    )
        ]



-- ACCOUNTS


accountsSection : Ctx -> Model -> Html Msg
accountsSection ctx model =
    case ctx.me of
        Nothing ->
            -- A server from before accounts: nothing to manage here.
            Ui.none

        Just me ->
            let
                myId =
                    Maybe.map .id me.user
            in
            Ui.section
                { title = "Accounts"
                , action =
                    if model.addingUser then
                        Nothing

                    else
                        Just (Ui.btn "ghost sm" { onPress = ShowAddUser True, busy = False, disabled = False } [ Icon.viewSized 15 Icon.plus, text "Add" ])
                , flush = True
                }
                [ case model.users of
                    Loading ->
                        Ui.skeletonRows 2

                    Broken e ->
                        div [ class "pad" ] [ Ui.errorNote "accounts" e Nothing ]

                    Got [] ->
                        Ui.empty "No accounts yet. Add one so nobody needs the admin token to sign in."

                    Got us ->
                        ul [ class "rows" ]
                            (List.indexedMap
                                (\i u ->
                                    let
                                        isMe =
                                            Just u.id == myId
                                    in
                                    li [ class "row", Ui.stagger i ]
                                        [ span [ class "avatar sm" ] [ text (initial u.username) ]
                                        , div [ class "grow" ]
                                            [ div [ class "row-title" ]
                                                [ strong [ class "break" ] [ text u.username ]
                                                , Ui.viewIf isMe (Ui.chip "outline" "you")
                                                ]
                                            , div [ class "row-sub" ]
                                                [ case u.lastLoginAt of
                                                    Just t ->
                                                        span [] [ text "signed in ", Ui.time ctx t ]

                                                    Nothing ->
                                                        text "never signed in"
                                                ]
                                            ]
                                        , if isMe then
                                            Ui.btn "ghost sm"
                                                { onPress = ShowChangePw (not model.changingPw), busy = False, disabled = False }
                                                [ text "Password" ]

                                          else
                                            Ui.confirm
                                                { armed = model.armed
                                                , key = "user:" ++ u.id
                                                , arm = Arm
                                                , onConfirm = DeleteUser u
                                                , label = [ Icon.view Icon.trash ]
                                                , confirmLabel = "Remove"
                                                , kind = "icon"
                                                , disabled = False
                                                , ariaLabel = Just ("Remove " ++ u.username)
                                                }
                                        ]
                                )
                                us
                            )
                , case ( model.changingPw, myId ) of
                    ( True, Just id ) ->
                        form [ class "inline-form pad bordered-top", onSubmit (ChangePw id) ]
                            [ input [ type_ "password", placeholder "Current password", autocomplete False, attribute "autocomplete" "current-password", required True, value model.currentPw, onInput CurrentPw ] []
                            , input [ type_ "password", placeholder "New password (10+ characters)", attribute "autocomplete" "new-password", required True, value model.nextPw, onInput NextPw ] []
                            , div [ class "button-row" ]
                                [ button [ class "btn btn-primary", classList [ ( "busy", model.savingPw ) ], type_ "submit", disabled model.savingPw ] [ text "Change password" ]
                                , Ui.btn "ghost" { onPress = ShowChangePw False, busy = False, disabled = False } [ text "Cancel" ]
                                ]
                            , Ui.hint [ text "Your other devices are signed out." ]
                            ]

                    _ ->
                        Ui.none
                , Ui.viewIf model.addingUser
                    (form [ class "inline-form pad bordered-top", onSubmit AddUser ]
                        [ input [ type_ "text", placeholder "Username", autocomplete False, spellcheck False, attribute "autocapitalize" "none", required True, value model.newUser, onInput NewUser, Html.Attributes.autofocus True ] []
                        , input [ type_ "password", placeholder "Password (10+ characters)", attribute "autocomplete" "new-password", required True, value model.newPassword, onInput NewPassword ] []
                        , div [ class "button-row" ]
                            [ button [ class "btn btn-primary", classList [ ( "busy", model.savingUser ) ], type_ "submit", disabled model.savingUser ] [ text "Add account" ]
                            , Ui.btn "ghost" { onPress = ShowAddUser False, busy = False, disabled = False } [ text "Cancel" ]
                            ]
                        , Ui.hint [ text "Everyone with an account can do everything here. Share the password over something private." ]
                        ]
                    )
                , Ui.viewIf (me.via == "token")
                    (div [ class "card-foot" ]
                        [ Ui.hint [ text "You're signed in with the admin token. Sign in with an account to change its password." ] ]
                    )
                ]


initial : String -> String
initial name =
    String.toUpper (String.left 1 name)



-- MCP


snippet : String -> Maybe String -> String -> Html Msg
snippet label hintText val =
    div [ class "snippet" ]
        [ p [ class "eyebrow" ] [ text label ]
        , button [ class "snippet-box", type_ "button", onClick (CopyText val label), attribute "title" "Tap to copy" ]
            [ span [ class "mono" ] [ text val ], Icon.viewSized 15 Icon.copy ]
        , case hintText of
            Just h ->
                Ui.hint [ text h ]

            Nothing ->
                Ui.none
        ]


mcpSection : Ctx -> Model -> Html Msg
mcpSection ctx model =
    let
        url =
            ctx.origin ++ "/mcp"

        mcpJson =
            E.encode 2
                (E.object
                    [ ( "mcpServers"
                      , E.object
                            [ ( "litehouse"
                              , E.object
                                    [ ( "type", E.string "http" )
                                    , ( "url", E.string url )
                                    , ( "headers", E.object [ ( "Authorization", E.string "Bearer ${LITEHOUSE_TOKEN}" ) ] )
                                    ]
                              )
                            ]
                      )
                    ]
                )
    in
    Ui.section { title = "Connect Claude", action = Nothing, flush = True }
        [ div [ class "pad" ]
            [ p [ class "lede muted" ] [ text "Let Claude deploy and manage apps here. The web, desktop and mobile apps sign in with OAuth: you approve once, and can revoke access below." ]
            , snippet "Connector URL" (Just "claude.ai → Settings → Connectors → Add custom connector. It then works in the mobile app too.") url
            ]
        , button
            [ class "disclosure"
            , type_ "button"
            , onClick ToggleMore
            , attribute "aria-expanded"
                (if model.moreSetups then
                    "true"

                 else
                    "false"
                )
            ]
            [ text "Claude Code and other setups", span [ class "chev", classList [ ( "flip", model.moreSetups ) ] ] [ Icon.viewSized 16 Icon.chevronDown ] ]
        , Ui.viewIf model.moreSetups
            (div [ class "pad disclosed" ]
                [ snippet "Claude Code (OAuth)" (Just "Then run /mcp in Claude Code and choose litehouse to sign in.") ("claude mcp add --transport http litehouse " ++ url)
                , snippet "Claude Code (admin token)" (Just "Set LITEHOUSE_TOKEN to your admin token first. It's never shown on this page.") ("claude mcp add --transport http litehouse " ++ url ++ " --header \"Authorization: Bearer $LITEHOUSE_TOKEN\"")
                , snippet ".mcp.json (cloud sessions)" (Just "Commit this to a repo and add LITEHOUSE_TOKEN as a secret in the cloud environment.") mcpJson
                , snippet "Local stdio" (Just "Uses the token from lh connect.") "claude mcp add litehouse -- lh mcp serve"
                ]
            )
        , div [ class "bordered-top" ]
            [ p [ class "eyebrow pad-label" ] [ text "Connected clients" ]
            , case model.mcp of
                Loading ->
                    Ui.skeletonRows 1

                Broken e ->
                    div [ class "pad" ] [ Ui.errorNote "MCP connections" e Nothing ]

                Got [] ->
                    Ui.empty "None yet."

                Got cs ->
                    ul [ class "rows" ]
                        (List.indexedMap
                            (\i c ->
                                li [ class "row", Ui.stagger i ]
                                    [ div [ class "grow" ]
                                        [ strong [] [ text c.clientName ]
                                        , div [ class "row-sub" ]
                                            [ text
                                                (if c.readOnly then
                                                    "read-only · last used "

                                                 else
                                                    "full access · last used "
                                                )
                                            , case c.lastUsedAt of
                                                Just t ->
                                                    Ui.time ctx t

                                                Nothing ->
                                                    text "never"
                                            , case c.approvedBy of
                                                Just who ->
                                                    text (" · approved by " ++ who)

                                                Nothing ->
                                                    Ui.none
                                            ]
                                        ]
                                    , Ui.confirm
                                        { armed = model.armed
                                        , key = "mcp:" ++ c.id
                                        , arm = Arm
                                        , onConfirm = Revoke c.id
                                        , label = [ text "Revoke" ]
                                        , confirmLabel = "Revoke?"
                                        , kind = "ghost sm"
                                        , disabled = False
                                        , ariaLabel = Nothing
                                        }
                                    ]
                            )
                            cs
                        )
            ]
        ]



-- S3 + GHCR


s3Section : Model -> Html Msg
s3Section model =
    let
        configured =
            case model.s3 of
                Got (Just _) ->
                    True

                _ ->
                    False

        field name f val type__ req ph =
            label [ class "field" ]
                [ span [ class "field-label" ] [ text name ]
                , input [ type_ type__, required req, autocomplete False, spellcheck False, attribute "autocapitalize" "none", placeholder ph, value val, onInput (S3Input f) ] []
                ]
    in
    Ui.section
        { title = "S3 backups"
        , action =
            Just
                (Ui.btn "ghost sm"
                    { onPress = EditS3 (not model.editingS3), busy = False, disabled = False }
                    [ text
                        (if model.editingS3 then
                            "Cancel"

                         else if configured then
                            "Replace"

                         else
                            "Configure"
                        )
                    ]
                )
        , flush = False
        }
        [ case model.s3 of
            Loading ->
                Ui.skeletonRows 2

            Broken e ->
                Ui.errorNote "S3 configuration" e Nothing

            Got Nothing ->
                Ui.viewIf (not model.editingS3)
                    (p [ class "lede muted" ] [ text "Not configured, so daily backups aren't running. ", code [] [ text "lh config s3 set" ], text " does the same from the CLI." ])

            Got (Just c) ->
                Ui.viewIf (not model.editingS3)
                    (div []
                        [ Ui.facts
                            (List.filterMap identity
                                [ Just (Ui.fact "Bucket" [ text c.bucket, span [ class "muted" ] [ text (" (" ++ c.region ++ ")") ] ])
                                , Just (Ui.fact "Access key" [ span [ class "mono" ] [ text c.accessKeyId ] ])
                                , c.endpoint |> Maybe.map (\e -> Ui.fact "Endpoint" [ span [ class "break" ] [ text e ] ])
                                , c.pathPrefix |> Maybe.map (\p_ -> Ui.fact "Prefix" [ text p_ ])
                                ]
                            )
                        , div [ class "button-row top-gap" ]
                            [ Ui.confirm
                                { armed = model.armed
                                , key = "s3"
                                , arm = Arm
                                , onConfirm = RemoveS3
                                , label = [ text "Remove" ]
                                , confirmLabel = "Remove S3 config?"
                                , kind = "ghost sm danger-text"
                                , disabled = False
                                , ariaLabel = Nothing
                                }
                            ]
                        ]
                    )
        , Ui.viewIf model.editingS3
            (form [ class "form-grid", onSubmit SaveS3 ]
                [ field "Access key id" AccessKey model.s3Form.accessKeyId "text" True ""
                , field "Secret access key" Secret model.s3Form.secretAccessKey "password" True ""
                , field "Bucket" Bucket model.s3Form.bucket "text" True ""
                , field "Region" Region model.s3Form.region "text" True "us-east-1"
                , field "Endpoint (optional)" Endpoint model.s3Form.endpoint "text" False "https://… for S3-compatible stores"
                , field "Path prefix (optional)" Prefix model.s3Form.pathPrefix "text" False ""
                , div [ class "span-all" ]
                    [ button [ class "btn btn-primary", classList [ ( "busy", model.savingS3 ) ], type_ "submit", disabled model.savingS3 ] [ text "Save configuration" ]
                    , Ui.hint [ text "Saving replaces the whole configuration. The secret key is write-only and never read back." ]
                    ]
                ]
            )
        ]


ghcrSection : Model -> Html Msg
ghcrSection model =
    let
        configured =
            Maybe.map .configured (Page.toMaybe model.ghcr) == Just True
    in
    Ui.section
        { title = "GHCR read token"
        , action =
            if configured then
                Just
                    (Ui.confirm
                        { armed = model.armed
                        , key = "ghcr"
                        , arm = Arm
                        , onConfirm = RemoveGhcr
                        , label = [ text "Remove" ]
                        , confirmLabel = "Remove?"
                        , kind = "ghost sm"
                        , disabled = False
                        , ariaLabel = Nothing
                        }
                    )

            else
                Nothing
        , flush = False
        }
        [ case model.ghcr of
            Loading ->
                Ui.skeletonRows 1

            Broken e ->
                Ui.errorNote "GHCR configuration" e Nothing

            Got g ->
                if g.configured then
                    p [ class "lede" ] [ text "Set: ", span [ class "mono" ] [ text (Maybe.withDefault "" g.token) ] ]

                else
                    p [ class "lede muted" ] [ text "Not set. Only needed to pull private images from ghcr.io." ]
        , form [ class "inline-form", onSubmit SaveGhcr ]
            [ input
                [ type_ "password"
                , placeholder
                    (if configured then
                        "New token"

                     else
                        "ghp_… / github_pat_…"
                    )
                , autocomplete False
                , value model.ghcrToken
                , onInput GhcrToken
                ]
                []
            , button [ class "btn btn-outline", classList [ ( "busy", model.savingGhcr ) ], type_ "submit", disabled (model.savingGhcr || String.trim model.ghcrToken == "") ]
                [ text
                    (if configured then
                        "Replace"

                     else
                        "Save"
                    )
                ]
            ]
        , Ui.hint [ text "Needs only ", code [] [ text "read:packages" ], text ". Stored server-side, never shown again." ]
        ]
