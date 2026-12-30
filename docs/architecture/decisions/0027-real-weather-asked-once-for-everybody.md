# 0027. The real weather, asked once for everybody

**Status:** Accepted [B] · **Date:** 30 December 2026

## Context

The map has the hour of Galicia, and until now it made its weather up: the same for everybody, right for the season, and never the one that it was. Borja asked for the real one, with three conditions: that no visitor is told to anybody, that the map never waits for it, and that nothing breaks if it does not come.

## Decision

**Only our server asks**, and asks [Open-Meteo](https://open-meteo.com): the weather of Santiago, hour by hour, for two days. The question carries where Santiago is and nothing else.

- `world/forecast/keep-forecast.ts` keeps the answer in memory for six hours. However many come in at once, it is asked once. When it is old, the next visitor takes the one that there is, and the new one is for those who come after
- The map reads `/forecast.json`, half a kilobyte, when somebody enters and not before. It comes with the lowest priority and nobody waits for it: if the map is already seen, the sky changes little by little
- Its codes, the ones of the World Meteorological Organization, become [our six skies](../../../apps/web/src/world/domain/forecast.ts)
- With no answer, with a slow one or with one that has run out, the map makes its weather up, as before. The clock says which of the two it is
- What a visitor chooses, a festival, a stop of the visit and a secret with its own sky are still in charge

## Consequences

- The licence of the data is CC BY 4.0: the panel of the clock says where they come from, with its link
- It is free for sites that do not make money, up to 10,000 questions a day. Here they are four
- The server has to be able to go out to `api.open-meteo.com`. If it cannot, nobody notices
- With `FORECAST=off` nothing is asked: the journeys use it, and so does whoever works without a network

## Alternatives

**Asking from the browser:** each visitor would tell a third party that they are here, and the policy of the site would have to let it. **MeteoGalicia:** it is the one of here, but it needs a key and its own map of codes, and all that is shown is one of six skies. **A file made each night:** another thing that runs by itself and that somebody has to look after.
