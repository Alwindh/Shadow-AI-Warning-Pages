# Zscaler setup

The pages work as **custom (externally hosted) end user notifications** in Zscaler Internet Access.

1. Host `dist/` somewhere users can reach, such as `https://aiwarning.example.com/` (see [hosting.md](hosting.md)).
2. Make sure Zscaler doesn't block or inspect the page itself: add its host, and the logging endpoint if logging is on, to an allow rule.
3. In `site.config.ts`, set `vendor.gateway` to your Zscaler cloud's gateway, such as `gateway.zscalertwo.net`. Your cloud name is in the admin portal URL.
4. In the ZIA admin portal, go to Administration > End User Notifications and choose a custom notification URL:
   - **Block** notification URL: `https://aiwarning.example.com/block/`
   - **Caution** notification URL: `https://aiwarning.example.com/warn/`

   The paths work even if Zscaler drops or rewrites a query string. `?mode=block` and `?mode=warn` on the root work too.

5. For a different page per case, point a rule's notification at another profile, such as `https://aiwarning.example.com/data-upload/warn/`.
6. Point your URL filtering or Cloud App Control rules for the Generative AI category (except your approved tool) to Block or Caution.

## Parameters Zscaler adds

Zscaler appends `url`, `cat`, `reason`, `reasoncode`, `rule`, `action`, `kind`, `referer`, `timebound`, `user` and `zsq`. The page uses:

| Parameter     | Use                                                                                                 |
| ------------- | --------------------------------------------------------------------------------------------------- |
| `url`         | Shown as host name ("You tried to open: chatgpt.com"), used to continue                             |
| `cat`, `rule` | Shown under "Details for the service desk", logged                                                  |
| `action`      | Sets warn mode if it contains caution, warn or coach, and block otherwise (an explicit `mode` wins) |
| `zsq`         | Request id for "continue anyway" (the part before the text `zsq`)                                   |
| `user`        | Only logged when `logging.includeUser` is on                                                        |

"Continue anyway" sends the browser to `https://<gateway>/_sm_ctn?_sm_url=<url>&_sm_rid=<id>&_sm_cat=<cat>`, which tells Zscaler that the user accepted the caution.

Test this with a real caution rule before you roll it out, because Zscaler can change these parameters. If the continue step fails, the user sees a Zscaler error and can still use the alternative.
