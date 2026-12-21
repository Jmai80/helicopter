# Helikoptern

Flyg räddningshelikopter i webbläsaren. Sex uppdrag som låses upp ett i taget, plus fri flygning.

| | Dator | Mobil |
|---|---|---|
| Styra | pilar eller WASD | spaken till vänster |
| Stiga / sjunka | mellanslag / Shift | knapparna till höger |
| Släppa vatten | E | knappen Släpp vatten |
| Paus, ljud | P, M | knapparna uppe till höger |

Släpper man allt stannar helikoptern i luften.

## Var finns vad?

- `src/systems/Missions.js`: uppdragen. Ett nytt uppdrag är ett nytt objekt i listan `UPPDRAG`.
- `src/systems/PhysicsSystem.js`: flygkänslan, alla värden står i `config`.
- `src/entities/Environment.js`: landskapet och platserna.
- `src/entities/Helicopter.js`: modellen.

`npm install`, sedan `npm run dev`. Allt på `main` publiceras av GitHub Actions.
