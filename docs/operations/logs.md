# Logs

Where to look at what has happened in the server, and what is never written there.

The website, Jen and Caddy write in the journal of the server. It is on its disk, it survives a restart and every new version, and it throws its oldest pages away by itself. The first day, to say how much it can keep:

```sh
sudo mkdir -p /etc/systemd/journald.conf.d
sudo tee /etc/systemd/journald.conf.d/bpaz.conf > /dev/null <<'END'
[Journal]
Storage=persistent
SystemMaxUse=500M
MaxRetentionSec=3month
END
sudo systemctl restart systemd-journald
```

| To see                                                             | In the server                                                              |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| What is happening now                                              | `docker compose logs --follow`                                             |
| The website and Jen, also of the versions before this one          | `journalctl CONTAINER_NAME=bpaz-dev-app-1 --since yesterday`               |
| Whoever is in front: certificates, and a site that does not answer | `journalctl CONTAINER_NAME=bpaz-dev-caddy-1 --since yesterday`             |
| The same in a file, to take it somewhere else                      | `journalctl CONTAINER_NAME=bpaz-dev-app-1 --since '1 week ago' > bpaz.log` |
| How much it takes                                                  | `journalctl --disk-usage`                                                  |

**It says what has failed and never to whom.** There is no line for each visit, and no address, browser or question gets there: [the privacy page](../../packages/content/src/privacy) promises it. Caddy writes all that by itself with each error, and our [`Caddyfile`](../../infra/Caddyfile) takes it out. Whoever uses another one has to do the same, and whoever writes a new line has to think of it before.

| Line                                                 | What it means                                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `The model failed: …`                                | Jen has answered with her search. With `credit` or `api-key` in it, look at the console of Claude |
| `The website has failed: GET /es, …`                 | A page that has not been served, and why. `Jen has failed` is the same for her                    |
| `The website has fallen (…), and everything stops`   | One of the two has died. Docker starts both again by itself                                       |
| `There is no forecast, and the map makes its own up` | Open-Meteo has not answered. It is asked again in five minutes, and nobody notices                |

A computer without that journal, such as a Mac, needs `LOG_DRIVER=local` in its `.env`.
