export const jarvanDecklist = `**Legend (1)**
**1x**Jarvaniv, Exemplar of Demacia
**Main Deck (40)**
**3x**Call to Glory
**2x**Concert Poster
**3x**Demacian Standard
**1x**Hidden Blade
**2x**Hold 'Em
**3x**Irresistible Faefolk
**1x**Jarvan IV, Martial Paragon
**1x**Kennen, Keeper of Balance
**3x**Lucian, Merciless
**3x**Nidalee, Cat Form
**3x**Pillaged Armory
**3x**Pit Rookie
**3x**Punch First
**2x**Rampage
**1x**Repulse
**1x**Skystrike Squadron
**1x**Tactical Retreat
**3x**Trifarian Captain
**1x**Vi, Peacekeeper
**Rune Deck (12)**
**8x**Body Rune
**4x**Order Rune
**Battlefields (3)**
**1x**Forbidding Waste
**1x**Hunters' Circle
**1x**Monastery of Hirana
**Sideboard (10)**
**1x**Decree of Strength
**2x**Imperial Decree
**1x**Rampage
**1x**Repulse
**2x**Ruin Runner
**2x**Salvage
**1x**Unyielding Spirit`;

// Independent expectations: names, quantities and sections must all survive.
export const jarvanSplitDecklist = jarvanDecklist
  .replaceAll("**", "")
  .replace(/^(\d+x)(.+)$/gm, "$1\n$2");

export const jarvanExpected = [
  ["legend", 1, "Jarvaniv, Exemplar of Demacia"],
  ["main", 3, "Call to Glory"],
  ["main", 2, "Concert Poster"],
  ["main", 3, "Demacian Standard"],
  ["main", 1, "Hidden Blade"],
  ["main", 2, "Hold 'Em"],
  ["main", 3, "Irresistible Faefolk"],
  ["main", 1, "Jarvan IV, Martial Paragon"],
  ["main", 1, "Kennen, Keeper of Balance"],
  ["main", 3, "Lucian, Merciless"],
  ["main", 3, "Nidalee, Cat Form"],
  ["main", 3, "Pillaged Armory"],
  ["main", 3, "Pit Rookie"],
  ["main", 3, "Punch First"],
  ["main", 2, "Rampage"],
  ["main", 1, "Repulse"],
  ["main", 1, "Skystrike Squadron"],
  ["main", 1, "Tactical Retreat"],
  ["main", 3, "Trifarian Captain"],
  ["main", 1, "Vi, Peacekeeper"],
  ["runes", 8, "Body Rune"],
  ["runes", 4, "Order Rune"],
  ["battlefields", 1, "Forbidding Waste"],
  ["battlefields", 1, "Hunters' Circle"],
  ["battlefields", 1, "Monastery of Hirana"],
  ["sideboard", 1, "Decree of Strength"],
  ["sideboard", 2, "Imperial Decree"],
  ["sideboard", 1, "Rampage"],
  ["sideboard", 1, "Repulse"],
  ["sideboard", 2, "Ruin Runner"],
  ["sideboard", 2, "Salvage"],
  ["sideboard", 1, "Unyielding Spirit"],
] as const;
