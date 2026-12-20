module Api exposing
    ( AppBackup
    , AppDetail
    , AppSummary
    , BackupCatalogEntry
    , BackupReport
    , BackupStatus
    , CheckStatus(..)
    , Deploy
    , DeployResult
    , EnvVar
    , Error(..)
    , GhcrConfig
    , HealthCheck
    , HealthSummary
    , McpConnection
    , Me
    , MetricSample
    , RollbackReport
    , S3Config
    , S3Input
    , ServerHealth
    , ServerInfo
    , User
    , addDomain
    , addUser
    , appBackups
    , appDetail
    , appMetrics
    , appsSummary
    , backupCatalog
    , backupStatus
    , changePassword
    , deleteApp
    , deleteEnv
    , deleteGhcr
    , deleteS3
    , deleteUser
    , deploys
    , domains
    , envVars
    , errorText
    , ghcrConfig
    , healthCheck
    , logs
    , me
    , mcpConnections
    , redeploy
    , removeDomain
    , revokeMcp
    , rollback
    , runBackup
    , s3Config
    , serverHealth
    , serverInfo
    , serverMetrics
    , setEnv
    , setGhcr
    , setHealthCheck
    , setS3
    , startApp
    , stopApp
    , restartApp
    , rebootServer
    , unsetHealthCheck
    , users
    )

{-| litehouse's JSON API (`src/api.rs`), the same one the `lh` CLI and the
MCP server use. The browser authenticates with an HttpOnly cookie set by
`/login`, which same-origin requests carry on their own; nothing here ever
sees a token. A 401 means the cookie is gone: `Main` sends the browser to
`/login`.
-}

import Http
import Json.Decode as D exposing (Decoder)
import Json.Encode as E
import Url



-- ERRORS


type Error
    = Unauthorized
    | NotFound String
    | Failed String


errorText : Error -> String
errorText err =
    case err of
        Unauthorized ->
            "Signed out"

        NotFound m ->
            m

        Failed m ->
            m



-- TYPES


type alias AppSummary =
    { id : String
    , name : String
    , state : String
    , url : String
    , lastDeployStatus : Maybe String
    , lastDeploySha : Maybe String
    , lastDeployAt : Maybe String
    }


type alias AppDetail =
    { id : String
    , name : String
    , state : String
    , url : String
    , image : Maybe String
    , repo : Maybe String
    , port_ : Maybe Int
    , customDomains : List String
    }


type alias Deploy =
    { id : String
    , image : String
    , gitSha : Maybe String
    , status : String
    , error : Maybe String
    , createdAt : String
    , updatedAt : String
    , log : String
    }


type alias DeployResult =
    { status : String
    , deployId : String
    , error : Maybe String
    }


type alias EnvVar =
    { key : String, value : String }


type alias MetricSample =
    { ts : String
    , cpu : Maybe Float
    , mem : Maybe Float
    , disk : Maybe Float
    }


type alias BackupReport =
    { ranAt : String
    , succeeded : List String
    , failed : List ( String, String )
    }


type alias BackupStatus =
    { lastDate : Maybe String
    , lastReport : Maybe BackupReport
    }


type alias BackupCatalogEntry =
    { id : String
    , appName : String
    , key : String
    , size : Float
    , status : String
    , createdAt : String
    }


type alias AppBackup =
    { date : String
    , key : String
    , size : Float
    , lastModified : Maybe String
    }


type alias RollbackReport =
    { restoredDate : String
    , safetyDate : Maybe String
    , started : Bool
    }


type alias ServerInfo =
    { version : String
    , domain : Maybe String
    , adminHost : Maybe String
    , dockerVersion : Maybe String
    , platform : Maybe String
    , appsTotal : Int
    , appsRunning : Int
    , localDev : Bool
    }


type alias S3Config =
    { accessKeyId : String
    , bucket : String
    , region : String
    , endpoint : Maybe String
    , pathPrefix : Maybe String
    }


type alias S3Input =
    { accessKeyId : String
    , secretAccessKey : String
    , bucket : String
    , region : String
    , endpoint : String
    , pathPrefix : String
    }


type alias GhcrConfig =
    { configured : Bool, token : Maybe String }


type CheckStatus
    = Ok_
    | Warn
    | Fail
    | Unknown


type alias HealthCheck =
    { id : String
    , group : String
    , title : String
    , status : CheckStatus
    , summary : String
    , detail : Maybe String
    , fix : Maybe String
    }


type alias HealthSummary =
    { ok : Int, warn : Int, fail : Int, unknown : Int }


type alias ServerHealth =
    { checkedAt : String
    , hostCheckedAt : Maybe String
    , hostname : Maybe String
    , os : Maybe String
    , uptimeSecs : Maybe Int
    , summary : HealthSummary
    , checks : List HealthCheck
    }


type alias McpConnection =
    { id : String
    , clientName : String
    , readOnly : Bool
    , lastUsedAt : Maybe String
    , approvedBy : Maybe String
    }


{-| Who is signed in: a named account, or the admin token itself.
-}
type alias Me =
    { user : Maybe { id : String, username : String }
    , via : String
    }


type alias User =
    { id : String
    , username : String
    , createdAt : Maybe String
    , lastLoginAt : Maybe String
    }



-- DECODERS


opt : String -> Decoder a -> Decoder (Maybe a)
opt field d =
    D.oneOf [ D.field field (D.nullable d), D.succeed Nothing ]


andMap : Decoder a -> Decoder (a -> b) -> Decoder b
andMap =
    D.map2 (|>)


appSummaryDecoder : Decoder AppSummary
appSummaryDecoder =
    D.succeed AppSummary
        |> andMap (D.field "id" D.string)
        |> andMap (D.field "name" D.string)
        |> andMap (D.field "state" D.string)
        |> andMap (D.field "url" D.string)
        |> andMap (opt "last_deploy_status" D.string)
        |> andMap (opt "last_deploy_sha" D.string)
        |> andMap (opt "last_deploy_at" D.string)


appDetailDecoder : Decoder AppDetail
appDetailDecoder =
    D.succeed AppDetail
        |> andMap (D.field "id" D.string)
        |> andMap (D.field "name" D.string)
        |> andMap (D.field "state" D.string)
        |> andMap (D.field "url" D.string)
        |> andMap (opt "image" D.string)
        |> andMap (opt "repo" D.string)
        |> andMap (opt "port" D.int)
        |> andMap (D.oneOf [ D.field "custom_domains" (D.list D.string), D.succeed [] ])


deployDecoder : Decoder Deploy
deployDecoder =
    D.succeed Deploy
        |> andMap (D.field "id" D.string)
        |> andMap (D.field "image" D.string)
        |> andMap (opt "git_sha" D.string)
        |> andMap (D.field "status" D.string)
        |> andMap (opt "error" D.string)
        |> andMap (D.field "created_at" D.string)
        |> andMap (D.oneOf [ D.field "updated_at" D.string, D.succeed "" ])
        |> andMap (D.oneOf [ D.field "log" D.string, D.succeed "" ])


deployResultDecoder : Decoder DeployResult
deployResultDecoder =
    D.map3 DeployResult
        (D.field "status" D.string)
        (D.oneOf [ D.field "deploy_id" D.string, D.succeed "" ])
        (opt "error" D.string)


metricDecoder : Decoder MetricSample
metricDecoder =
    D.map4 MetricSample
        (D.field "ts" D.string)
        (opt "cpu_pct" D.float)
        (opt "mem_bytes" D.float)
        (opt "disk_bytes" D.float)


reportDecoder : Decoder BackupReport
reportDecoder =
    D.map3 BackupReport
        (D.field "ran_at" D.string)
        (D.field "succeeded" (D.list D.string))
        (D.field "failed" (D.list (D.map2 Tuple.pair (D.index 0 D.string) (D.index 1 D.string))))


backupStatusDecoder : Decoder BackupStatus
backupStatusDecoder =
    D.map2 BackupStatus
        (opt "last_backup_date" D.string)
        (opt "last_backup_report" reportDecoder)


catalogDecoder : Decoder BackupCatalogEntry
catalogDecoder =
    D.map6 BackupCatalogEntry
        (D.field "id" (D.oneOf [ D.string, D.map String.fromInt D.int ]))
        (D.field "app_name" D.string)
        (D.field "s3_key" D.string)
        (D.oneOf [ D.field "size_bytes" D.float, D.succeed 0 ])
        (D.oneOf [ D.field "status" D.string, D.succeed "" ])
        (D.field "created_at" D.string)


appBackupDecoder : Decoder AppBackup
appBackupDecoder =
    D.map4 AppBackup
        (D.field "date" D.string)
        (D.field "key" D.string)
        (D.oneOf [ D.field "size_bytes" D.float, D.succeed 0 ])
        (opt "last_modified" D.string)


rollbackDecoder : Decoder RollbackReport
rollbackDecoder =
    D.map3 RollbackReport
        (D.field "restored_date" D.string)
        (opt "safety_backup_date" D.string)
        (D.oneOf [ D.field "started" D.bool, D.succeed True ])


serverInfoDecoder : Decoder ServerInfo
serverInfoDecoder =
    D.succeed ServerInfo
        |> andMap (D.field "version" D.string)
        |> andMap (opt "domain" D.string)
        |> andMap (opt "admin_host" D.string)
        |> andMap (opt "docker_version" D.string)
        |> andMap (opt "platform" D.string)
        |> andMap (D.oneOf [ D.field "apps_total" D.int, D.succeed 0 ])
        |> andMap (D.oneOf [ D.field "apps_running" D.int, D.succeed 0 ])
        |> andMap (D.oneOf [ D.field "local_dev" D.bool, D.succeed False ])


s3Decoder : Decoder S3Config
s3Decoder =
    D.map5 S3Config
        (D.field "access_key_id" D.string)
        (D.field "bucket" D.string)
        (D.field "region" D.string)
        (opt "endpoint" D.string)
        (opt "path_prefix" D.string)


ghcrDecoder : Decoder GhcrConfig
ghcrDecoder =
    D.map2 GhcrConfig
        (D.oneOf [ D.field "configured" D.bool, D.succeed False ])
        (opt "token" D.string)


checkStatusDecoder : Decoder CheckStatus
checkStatusDecoder =
    D.string
        |> D.map
            (\s ->
                case s of
                    "ok" ->
                        Ok_

                    "warn" ->
                        Warn

                    "fail" ->
                        Fail

                    _ ->
                        Unknown
            )


checkDecoder : Decoder HealthCheck
checkDecoder =
    D.succeed HealthCheck
        |> andMap (D.field "id" D.string)
        |> andMap (D.field "group" D.string)
        |> andMap (D.field "title" D.string)
        |> andMap (D.field "status" checkStatusDecoder)
        |> andMap (D.oneOf [ D.field "summary" D.string, D.succeed "" ])
        |> andMap (opt "detail" D.string)
        |> andMap (opt "fix" D.string)


healthDecoder : Decoder ServerHealth
healthDecoder =
    D.succeed ServerHealth
        |> andMap (D.field "checked_at" D.string)
        |> andMap (opt "host_checked_at" D.string)
        |> andMap (opt "hostname" D.string)
        |> andMap (opt "os" D.string)
        |> andMap (opt "uptime_secs" D.int)
        |> andMap
            (D.field "summary"
                (D.map4 HealthSummary
                    (D.field "ok" D.int)
                    (D.field "warn" D.int)
                    (D.field "fail" D.int)
                    (D.field "unknown" D.int)
                )
            )
        |> andMap (D.field "checks" (D.list checkDecoder))


mcpDecoder : Decoder McpConnection
mcpDecoder =
    D.map5 McpConnection
        (D.field "id" D.string)
        (D.oneOf [ D.field "client_name" D.string, D.succeed "Unnamed client" ])
        (D.oneOf [ D.field "read_only" D.bool, D.succeed False ])
        (opt "last_used_at" D.string)
        (opt "approved_by" D.string)


idDecoder : Decoder String
idDecoder =
    D.oneOf [ D.string, D.map String.fromInt D.int ]


meDecoder : Decoder Me
meDecoder =
    D.map2 Me
        (opt "user"
            (D.map2 (\i u -> { id = i, username = u })
                (D.field "id" idDecoder)
                (D.field "username" D.string)
            )
        )
        (D.oneOf [ D.field "via" D.string, D.succeed "session" ])


userDecoder : Decoder User
userDecoder =
    D.map4 User
        (D.field "id" idDecoder)
        (D.field "username" D.string)
        (opt "created_at" D.string)
        (opt "last_login_at" D.string)



-- TRANSPORT


type Body a
    = Json (Decoder a)
    | Text (String -> a)


{-| Read a response the way the server writes them: JSON or plain text on
success, and on failure a JSON `{"error": ...}` when there is one, else the
raw text.
-}
expect : (Result Error a -> msg) -> Body a -> Http.Expect msg
expect toMsg body =
    Http.expectStringResponse toMsg <|
        \response ->
            case response of
                Http.GoodStatus_ _ text ->
                    case body of
                        Json decoder ->
                            D.decodeString decoder text
                                |> Result.mapError (\e -> Failed ("Unexpected reply from the server: " ++ D.errorToString e))

                        Text f ->
                            Ok (f text)

                Http.BadStatus_ meta text ->
                    let
                        message =
                            case D.decodeString (D.field "error" D.string) text of
                                Ok m ->
                                    m

                                Err _ ->
                                    if String.isEmpty (String.trim text) then
                                        meta.statusText

                                    else
                                        String.trim text
                    in
                    if meta.statusCode == 401 then
                        Err Unauthorized

                    else if meta.statusCode == 404 then
                        Err (NotFound message)

                    else
                        Err (Failed message)

                Http.Timeout_ ->
                    Err (Failed "The server took too long to answer.")

                Http.NetworkError_ ->
                    Err (Failed "Can't reach the server. Check your connection.")

                Http.BadUrl_ u ->
                    Err (Failed ("Bad URL: " ++ u))


request : String -> String -> Maybe E.Value -> Body a -> (Result Error a -> msg) -> Cmd msg
request method path body decode toMsg =
    Http.request
        { method = method
        , headers = []
        , url = "/api" ++ path
        , body =
            case body of
                Just v ->
                    Http.jsonBody v

                Nothing ->
                    Http.emptyBody
        , expect = expect toMsg decode
        , timeout = Nothing
        , tracker = Nothing
        }


get : String -> Decoder a -> (Result Error a -> msg) -> Cmd msg
get path decoder =
    request "GET" path Nothing (Json decoder)


{-| A call whose reply body doesn't matter.
-}
act : String -> String -> Maybe E.Value -> (Result Error () -> msg) -> Cmd msg
act method path body =
    request method path body (Text (\_ -> ()))


app : String -> String
app name =
    "/apps/" ++ Url.percentEncode name



-- CALLS


appsSummary : (Result Error (List AppSummary) -> msg) -> Cmd msg
appsSummary =
    get "/apps/summary" (D.list appSummaryDecoder)


appDetail : String -> (Result Error AppDetail -> msg) -> Cmd msg
appDetail name =
    get (app name ++ "/summary") appDetailDecoder


appMetrics : String -> (Result Error (List MetricSample) -> msg) -> Cmd msg
appMetrics name =
    get (app name ++ "/metrics?hours=24") (D.list metricDecoder)


serverMetrics : (Result Error (List MetricSample) -> msg) -> Cmd msg
serverMetrics =
    get "/metrics/server?hours=24" (D.list metricDecoder)


deploys : String -> Int -> (Result Error (List Deploy) -> msg) -> Cmd msg
deploys name limit =
    get (app name ++ "/deploys?limit=" ++ String.fromInt limit) (D.list deployDecoder)


envVars : String -> (Result Error (List EnvVar) -> msg) -> Cmd msg
envVars name =
    get (app name ++ "/env")
        (D.list
            (D.map2 EnvVar
                (D.field "key" D.string)
                (D.oneOf [ D.field "value" D.string, D.succeed "" ])
            )
        )


setEnv : String -> String -> String -> (Result Error () -> msg) -> Cmd msg
setEnv name key value =
    act "POST" (app name ++ "/env") (Just (E.object [ ( "key", E.string key ), ( "value", E.string value ) ]))


deleteEnv : String -> String -> (Result Error () -> msg) -> Cmd msg
deleteEnv name key =
    act "POST"
        (app name ++ "/env")
        (Just (E.object [ ( "key", E.string key ), ( "value", E.string "" ), ( "delete", E.bool True ) ]))


redeploy : String -> String -> (Result Error DeployResult -> msg) -> Cmd msg
redeploy name image =
    request "POST" (app name ++ "/deploy") (Just (E.object [ ( "image", E.string image ) ])) (Json deployResultDecoder)


logs : String -> Int -> (Result Error String -> msg) -> Cmd msg
logs name lines =
    request "GET" (app name ++ "/logs?lines=" ++ String.fromInt lines) Nothing (Text identity)


startApp : String -> (Result Error () -> msg) -> Cmd msg
startApp name =
    act "POST" (app name ++ "/start") Nothing


stopApp : String -> (Result Error () -> msg) -> Cmd msg
stopApp name =
    act "POST" (app name ++ "/stop") Nothing


restartApp : String -> (Result Error () -> msg) -> Cmd msg
restartApp name =
    act "POST" (app name ++ "/restart") Nothing


deleteApp : String -> (Result Error () -> msg) -> Cmd msg
deleteApp name =
    act "DELETE" (app name) Nothing


domains : String -> (Result Error (List String) -> msg) -> Cmd msg
domains name =
    get (app name ++ "/domains") (D.list D.string)


addDomain : String -> String -> (Result Error () -> msg) -> Cmd msg
addDomain name domain =
    act "POST" (app name ++ "/domains") (Just (E.object [ ( "domain", E.string domain ) ]))


removeDomain : String -> String -> (Result Error () -> msg) -> Cmd msg
removeDomain name domain =
    act "DELETE" (app name ++ "/domains") (Just (E.object [ ( "domain", E.string domain ) ]))


healthCheck : String -> (Result Error (Maybe String) -> msg) -> Cmd msg
healthCheck name =
    get (app name ++ "/health-check") (D.nullable D.string)


setHealthCheck : String -> String -> (Result Error () -> msg) -> Cmd msg
setHealthCheck name path =
    act "POST" (app name ++ "/health-check") (Just (E.object [ ( "path", E.string path ) ]))


unsetHealthCheck : String -> (Result Error () -> msg) -> Cmd msg
unsetHealthCheck name =
    act "DELETE" (app name ++ "/health-check") Nothing


appBackups : String -> (Result Error (List AppBackup) -> msg) -> Cmd msg
appBackups name =
    get (app name ++ "/backups") (D.list appBackupDecoder)


rollback : String -> String -> (Result Error RollbackReport -> msg) -> Cmd msg
rollback name date =
    request "POST" (app name ++ "/rollback") (Just (E.object [ ( "date", E.string date ) ])) (Json rollbackDecoder)


backupStatus : (Result Error BackupStatus -> msg) -> Cmd msg
backupStatus =
    get "/backups/status" backupStatusDecoder


backupCatalog : (Result Error (List BackupCatalogEntry) -> msg) -> Cmd msg
backupCatalog =
    get "/backups/catalog" (D.list catalogDecoder)


runBackup : (Result Error BackupReport -> msg) -> Cmd msg
runBackup =
    request "POST" "/backups/run" Nothing (Json reportDecoder)


serverInfo : (Result Error ServerInfo -> msg) -> Cmd msg
serverInfo =
    get "/server/info" serverInfoDecoder


{-| Reboot the host. The server answers before it goes down.
-}
rebootServer : (Result Error () -> msg) -> Cmd msg
rebootServer =
    act "POST" "/server/reboot" Nothing


serverHealth : (Result Error ServerHealth -> msg) -> Cmd msg
serverHealth =
    get "/server/health" healthDecoder


{-| `Nothing` when S3 isn't configured yet (the server answers 404).
-}
s3Config : (Result Error (Maybe S3Config) -> msg) -> Cmd msg
s3Config toMsg =
    get "/config/s3"
        s3Decoder
        (\r ->
            case r of
                Err (NotFound _) ->
                    toMsg (Ok Nothing)

                _ ->
                    toMsg (Result.map Just r)
        )


setS3 : S3Input -> (Result Error () -> msg) -> Cmd msg
setS3 input =
    let
        optional s =
            if String.isEmpty (String.trim s) then
                E.null

            else
                E.string (String.trim s)
    in
    act "POST"
        "/config/s3"
        (Just
            (E.object
                [ ( "access_key_id", E.string (String.trim input.accessKeyId) )
                , ( "secret_access_key", E.string input.secretAccessKey )
                , ( "bucket", E.string (String.trim input.bucket) )
                , ( "region", E.string (String.trim input.region) )
                , ( "endpoint", optional input.endpoint )
                , ( "path_prefix", optional input.pathPrefix )
                ]
            )
        )


deleteS3 : (Result Error () -> msg) -> Cmd msg
deleteS3 =
    act "DELETE" "/config/s3" Nothing


ghcrConfig : (Result Error GhcrConfig -> msg) -> Cmd msg
ghcrConfig =
    get "/config/ghcr" ghcrDecoder


setGhcr : String -> (Result Error () -> msg) -> Cmd msg
setGhcr token =
    act "POST" "/config/ghcr" (Just (E.object [ ( "token", E.string token ) ]))


deleteGhcr : (Result Error () -> msg) -> Cmd msg
deleteGhcr =
    act "DELETE" "/config/ghcr" Nothing


mcpConnections : (Result Error (List McpConnection) -> msg) -> Cmd msg
mcpConnections =
    get "/mcp/connections" (D.list mcpDecoder)


revokeMcp : String -> (Result Error () -> msg) -> Cmd msg
revokeMcp id =
    act "DELETE" ("/mcp/connections/" ++ Url.percentEncode id) Nothing


{-| `Nothing` on a server without accounts (it answers 404).
-}
me : (Result Error (Maybe Me) -> msg) -> Cmd msg
me toMsg =
    get "/me"
        meDecoder
        (\r ->
            case r of
                Err (NotFound _) ->
                    toMsg (Ok Nothing)

                _ ->
                    toMsg (Result.map Just r)
        )


users : (Result Error (List User) -> msg) -> Cmd msg
users =
    get "/users" (D.list userDecoder)


addUser : String -> String -> (Result Error () -> msg) -> Cmd msg
addUser username password =
    act "POST" "/users" (Just (E.object [ ( "username", E.string username ), ( "password", E.string password ) ]))


deleteUser : String -> (Result Error () -> msg) -> Cmd msg
deleteUser id =
    act "DELETE" ("/users/" ++ Url.percentEncode id) Nothing


changePassword : String -> String -> Maybe String -> (Result Error () -> msg) -> Cmd msg
changePassword id password current =
    act "POST"
        ("/users/" ++ Url.percentEncode id ++ "/password")
        (Just
            (E.object
                (( "password", E.string password )
                    :: (case current of
                            Just c ->
                                [ ( "current_password", E.string c ) ]

                            Nothing ->
                                []
                       )
                )
            )
        )
