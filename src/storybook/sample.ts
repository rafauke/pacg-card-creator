import { CREDITS_PAGE } from './credits'

export const SAMPLE_STORYBOOK_NAME = 'Demo: The Ember Crown'
export const SAMPLE_JOURNAL_NAME = 'Demo: The Ember Crown Journal'

export const SAMPLE_STORYBOOK = `:::cover
Storybook: The Ember Crown
A short Adventure Path for 1-4 characters
:::

\\page

${CREDITS_PAGE}
\\page

# Adventure Path: The Ember Crown

Someone is buying up the old ledgers of the Hollowmere valley, and burning whatever they can't buy. This Adventure Path uses **The Ember Crown Journal**. When you are told to read a journal entry, find its number in the journal and read only that entry. If an entry doesn't send you to another entry, close the journal and return to the game where you left off. Keep the keyword sheet at the back of the journal; when an entry gives you a keyword, cross it off. New players can start with <<Edda Thorn|Character Front>> and her cohort <<Pitch>>.

:::box During This Adventure Path
At the start of each adventure, perform a harrowing.

At the start of each scenario, after drawing your starting hand, add your harrow to it.

Display the wildcard <<Signs of the Ash>>. At the start of each scenario, roll 1d6 to choose its active power.

Rallied supporters form the supporters deck. At the start of each scenario, each character may draw a supporter from it. Supporters are used by burying them. After the scenario, return all supporters to the supporters deck.

When a scenario lists Proxy A, use the <<Ember Henchman>> proxies (A1-A4). The story bane they stand in for also has the Fire trait.
:::

### Complete these adventures in this order:

#### Adventure 1: Ashes on the Road [ ]N [ ]H [ ]L

**Build the Vault:** At the start of the Adventure Path, the vault should contain all level 0 and 1 cards from the Core Set, plus <<Cinder Bolt>>, <<Soot-Stained Leather>>, <<Lamp Oil>>, <<Hollowmere Watchman>>, <<Wandering Priest>>, <<Burn Salve>> and <<Blessing of the Hearth>>, and the banes <<Ember Beetle>>, <<Bandit>>, <<Smoke Hound>> and <<Thorn Thicket>>.

:::box During This Adventure
The Harrow suit is Keys. Add 1d4 to Dexterity non-combat checks.
:::

:::table Complete These Scenarios in This Order: | N | H | L
**1A** | The Burning Mill *(page 5)*
**1B** | The Watchtower Cellar *(page 6)*
:::

:::reward Adventure Reward
Each character gets a hero point. If you have {{Miller's Friend}}, read journal entry [[miller-thanks]].
:::

\\page

# Adventure Path: The Ember Crown

#### Adventure 2: The Ledger War [ ]N [ ]H [ ]L

**Upgrade the Vault:** Add all level 2 cards from the Core Set.

:::box During This Adventure
The Harrow suit is Hammers. Add 1d4 to Strength combat checks.
:::

:::table Complete These Scenarios in This Order: | N | H | L
**2A** | The Ledger Market *(page 7)*
**2B** | Corvin's Debtors *(page 8)*
:::

:::reward Adventure Reward
Each character gets a hero point. Rally the supporter <<Ledger Clerk>>. Add <<Ember-Forged Blade>> to the vault.
:::

#### Adventure 3: The Cinder Gate [ ]N [ ]H [ ]L

**Upgrade the Vault:** Add all level 3 cards from the Core Set. Remove all level 0 monsters and barriers that don't have the Veteran trait.

:::box During This Adventure
The Harrow suit is Crowns. Add 1d4 to Charisma non-combat checks.
:::

:::table Complete These Scenarios in This Order: | N | H | L
**3A** | The Road North *(page 9)*
**3B** | The Cinder Gate *(page 10)*
:::

:::reward Adventure Reward
Each character gets a hero point and may take the alternate role <<Ember Pact|Character Role Alt>>.
:::

:::reward Adventure Path Reward
Each character gets a hero point. Then read the ending your last scenario sends you to.
:::

\\page

# Adventure 1: Ashes on the Road

## Scenario 1A: The Burning Mill

### Read the Following Aloud:

:::columns 2
The road to Hollowmere smells of smoke long before the mill comes into view. The great wheel turns slowly through a curtain of flame while the miller's family watches from the field.

"They asked for the old ledger," the miller says. "When I said I didn't have it, they lit the roof. Stop them before they reach the granary!"
:::

:::table Story Banes
**Danger** | <<Mill Thug>>
**Villain** | <<Masked Arsonist>>
**Henchmen (Closing)** | <<Burning Wheel>><br><<Ash Cultist>>–Proxy A
:::

:::columns 2
:::table Locations
| Base
1 | Mill
1 | Farmhouse
2 | Forest
3 | Village
4 | Bridge
:::

\\column

:::box During This Scenario
Shuffle <<Smoldering Rubble>> into the Mill. When you close it, each character may recharge a card.

When you fail a check against a Fire bane, gain the scourge <<Choking Smoke>>.

When the hourglass is empty, the granary burns: you lose the scenario.
:::
:::

### Development:

:::choices
If you won -> mill-saved
If you lost -> mill-lost
:::

:::reward
Each character gets a hero point.
:::

\\page

# Adventure 1: Ashes on the Road

## Scenario 1B: The Watchtower Cellar

### Read the Following Aloud:

:::columns 2 keep
The arsonists' tracks lead north to the old watchtower, a broken tooth of stone that nobody in Hollowmere will go near after dark. {letters=-2}

Lamplight flickers somewhere below the ground floor. Whatever the riders wanted from the mill, they have hidden it here. {letters=-1.5}
:::

:::table Story Banes
**Danger** | <<Mill Thug>>
**Villain** | <<Corvin Ashe>>
**Henchmen (Closing)** | <<Ash Cultist>>–Proxy A
:::

:::columns 2
:::table Locations
| Base
1 | <<Watchtower>>
1 | Graveyard
2 | Cave
3 | Forest
4 | Village
:::

\\column

:::box During This Scenario
When you close the Watchtower, flip its card instead of banishing it and build the <<Watchtower Cellar>> as a small location, without story banes. Characters there don't move.

When the hourglass is empty, Corvin Ashe escapes: you lose the scenario.
:::
:::

### Development:

:::choices
If you won -> tower-won
If you lost -> tower-lost
:::

:::reward
Each character gets a hero point.
:::

\\page

# Adventure 2: The Ledger War

## Scenario 2A: The Ledger Market

### Read the Following Aloud:

:::columns 2
Every ledger in the valley seems to have found its way to the night market under Hollowmere's bridge. Buyers in masks bid in whispers, and the stalls smell of lamp oil. {letters=-2}

Somewhere among them is the person who hired the arsonists. Find them before the market packs up and disappears.
:::

:::setup
If you have {{Ledger Found}}, read journal entry [[ledger-shown]] before you build the locations. Otherwise, read journal entry [[ledger-missing]].
:::

:::table Story Banes
**Danger** | <<Falling Embers>>
**Villain** | <<Masked Buyer>>
**Henchmen (Closing)** | <<Ash Cultist>>–Proxy A
:::

:::columns 2
:::table Locations
| Base
1 | <<Market>>
1 | Bridge
2 | Village
3 | Warehouse
4 | Farmhouse
:::

\\column

:::box During This Scenario
The Masked Buyer can't be defeated while the Market is open.
:::
:::

### Development:

:::choices
If you won and have {{Ledger Found}} -> buyer-named
If you won without it -> buyer-escapes
If you lost -> market-burns
:::

\\page

# Adventure 2: The Ledger War

## Scenario 2B: Corvin's Debtors

### Read the Following Aloud:

:::columns 2
Corvin Ashe never burned a ledger he could sell. Half the farms in the valley owe him money, and the debts are written in his own hand.

Tonight he is collecting, farm by farm, with his men and a hired torch. Shut every door in the valley to them before morning.
:::

:::table Story Banes
**Danger** | <<Mill Thug>>
**Villain** | None
**Henchmen (Closing)** | <<Corvin Ashe>><br><<Masked Arsonist>><br><<Debt Collector>>–Proxy A
:::

:::columns 2
:::table Locations
| Base
1 | Farmhouse
1 | Mill
1 | Bridge
2 | Forest
3 | Village
4 | Graveyard
:::

\\column

:::box During This Scenario
When you defeat Corvin Ashe, if you have {{Ashmarked}}, read journal entry [[ash-whispers]].

To win, close all locations.
:::
:::

### Development:

:::choices
If you won -> corvin-bargain
If you lost -> debtors-scatter
:::

:::reward
Each character gets a hero point.
:::

\\page

# Adventure 3: The Cinder Gate

## Scenario 3A: The Road North

### Read the Following Aloud:

:::columns 2
The letter in Corvin's satchel ends with a single line: *the Crown wakes at the Cinder Gate.* The road north climbs into black hills where the snow falls grey.

A lone gatewarden keeps the last bridge. She will let no one pass who cannot prove why they've come.
:::

:::setup
If you have {{Corvin's Debt}}, read journal entry [[debt-called]] before you build the locations.
:::

:::table Story Banes
**Danger** | <<Falling Embers>>
**Villain** | <<Ash Drake>>
**Henchmen (Closing)** | A level 2 story bane from the <<Ember Crown Roster>><br><<Ash Cultist>>–Proxy A
:::

:::columns 2
:::table Locations
| Base
1 | Mountain Pass
1 | Bridge
2 | Cave
3 | Forest
4 | Graveyard
:::

\\column

:::box During This Scenario
Shuffle <<Collapsed Bridge>> into the Bridge. When you close the Bridge, read journal entry [[gatewarden]].
:::
:::

### Development:

:::choices
If you won -> road-won
If you lost -> road-lost
:::

\\page

# Adventure 3: The Cinder Gate

## Scenario 3B: The Cinder Gate

### Read the Following Aloud:

:::columns 2 keep
The Cinder Gate is a ring of black stone set into the mountain, and inside it something burns without fuel. On a throne of ash sits a crown of embers, and beside it waits the one who bought every ledger in the valley.

"You've read my books," says the Cinder Queen. "Now you know what Hollowmere owes me."
:::

:::table Story Banes
**Danger** | <<Falling Embers>>
**Villain** | <<Cinder Queen>>
**Henchmen (Closing)** | <<Ash Cultist>><br><<Ash Drake>><br><<Masked Buyer>>
:::

:::columns 2
:::table Locations
| Base
1 | <<Cinder Gate>>
1 | Mountain Pass
2 | Cave
3 | Graveyard
4 | Forest
:::

\\column

:::box During This Scenario
Shuffle the <<Ember Villain>> proxy into the Cinder Gate in place of the Cinder Queen.

The Cinder Queen can't be defeated while the Cinder Gate is open.
:::
:::

### Development:

:::choices
If you won and have {{Miller's Friend}} -> ending-home
If you won without it -> ending-crown
If you lost -> ending-ash
:::

\\page

:::backcover
Smoke rises over Hollowmere, and someone is buying up the old ledgers. Follow the ashes north before the whole valley burns.

A short demo Adventure Path for the PACG Card Creator: three adventures, six scenarios, one journal, five keywords and a small card set.
:::
`

export const SAMPLE_JOURNAL = `:::cover
Journal: The Ember Crown
Read only the entry you are sent to
:::

\\page

# The Ember Crown Journal

## How to Use This Journal

The storybook, scenario cards and other entries send you here with a number. Find that entry and read only it. Entries are not in story order, so don't read on. If an entry doesn't send you to another entry, close the journal and return to the game where you left off.

When an entry gives you a keyword, cross it off on the keyword sheet at the back. Later entries and scenarios check for keywords: what you did in Hollowmere follows you to the Cinder Gate.

:::keywords
Miller's Friend
Ashmarked
Ledger Found
Corvin's Debt
Gatewarden's Seal
:::

:::entry mill-saved
The granary stands. The miller grips your hand with both of his, too moved to speak, and his daughter presses a sooty wooden token into your palm: a mill wheel, carved by hand.

:::gain Miller's Friend
:::

:::entry mill-lost
The granary goes up with a roar, and the smoke follows you for days. You cough black for a week, and the ash in your hair won't wash out.

:::gain Ashmarked
:::

:::entry miller-thanks
<<Miller Ostrand>> finds you at the crossroads with a cart of flour and a worn coin. "For the road," he says. Each character may recharge a card from their discards, then shuffle their deck.
:::

:::entry tower-door
The watchtower door hangs from one hinge. Inside, a stair winds up into the dark and a trapdoor leads down.

If you want to climb the stair first, go to [[tower-top]]. Otherwise, open the trapdoor: flip the Watchtower and go on in the cellar.
:::

:::entry tower-top
Wind whistles through the broken roof. Someone has scratched a map of the valley into the stone, with the mill crossed out. You climb back down and open the trapdoor: flip the Watchtower and go on in the cellar.
:::

:::entry cellar
The cellar is quiet at last, and it smells of lamp oil. Crates of torches line the walls, each stamped with a crown of flames.

Each character may attempt a Perception 8 check. If any character succeeds, go to [[ledger-page]]. Otherwise, go to [[smoke]].
:::

:::entry ledger-page
Behind the crates, wrapped in oilcloth, is the miller's ledger. Its last page lists every mill in the valley, each with a date. Hollowmere's is tomorrow.

:::gain Ledger Found
:::

:::entry smoke
A torch tips over. Smoke pours down the stair. Each character suffers 1 Fire damage, then you flee outside empty-handed.

:::gain Ashmarked
:::

:::entry tower-won
Corvin Ashe drops his satchel as he runs. Inside is a letter signed with a single burned initial: C. It orders the riders to the night market under the bridge.

If you don't have {{Ledger Found}}, the satchel also holds a torn ledger page; gain it now.

:::gain Ledger Found
:::

:::entry tower-lost
Corvin escapes into the night, and the watchtower burns behind him. You learn nothing but the smell of his lamp oil, and you'll know it again.
:::

:::entry ledger-shown
You hold up the miller's ledger as you walk into the market. The whispering stops. Every buyer in the market knows exactly what it is, and one of them leaves very quickly. Shuffle the <<Masked Buyer>> into the <<Market>>.
:::

:::entry ledger-missing
Without the ledger you are just more strangers in masks. The buyers ignore you. Each character discards a random card from their hand.
:::

:::entry market-stall
A stall keeper sells you a ledger for a silver coin: one of Corvin's debt books, full of names you recognize from Hollowmere.

:::choices
If you have {{Miller's Friend}} -> stall-friend
Otherwise -> stall-stranger
:::
:::

:::entry stall-friend
The stall keeper recognizes the carved mill wheel on your belt. "Ostrand's friends are mine," she says, and pushes a second book across the table for free. Each character may draw a card.
:::

:::entry stall-stranger
The stall keeper counts your coin twice and says nothing more. You get what you paid for.
:::

:::entry buyer-named
With the miller's ledger in hand you can match the buyer's purchases page by page. The trail ends with one name, written in ash: the Cinder Queen. Each character draws a new blessing.
:::

:::entry buyer-escapes
The Masked Buyer slips away in the crowd. All you keep is the smell of lamp oil and a direction: north.
:::

:::entry market-burns
The market goes up like dry paper, and the buyers vanish into the smoke. Your clothes will smell of it for weeks.

:::gain Ashmarked
:::

:::entry ash-whispers
As Corvin falls, the ash on your hands stirs and whispers in his voice. "She marked you too," it says. "She'll know you at the Gate." Each character suffers 1 Mental damage, but you may succeed at a Wisdom 6 check to recharge a card.
:::

:::entry corvin-bargain
Every door in the valley is barred, and Corvin's men are gone. He kneels in the mud, bleeding and laughing. "Let me go, and I'll owe you. I always pay my debts. Eventually."

:::choices
If you let him go -> corvin-freed
If you hand him to the farmers -> corvin-judged
:::
:::

:::entry corvin-freed
Corvin bows, too low to be sincere, and is gone before sunrise.

:::gain Corvin's Debt
:::

:::entry corvin-judged
The farmers take Corvin to the village jail. For the first time in years, nobody in Hollowmere owes him anything. Each character draws a new blessing.
:::

:::entry debtors-scatter
Corvin's men reach the farms first. By morning the valley is quiet, and half the families have packed up and gone. Banish a random ally from the vault.
:::

:::entry debt-called
A rider in a familiar cloak meets you at the foot of the pass. "Corvin pays his debts," he says, and hands you a map of the safe paths. Remove the Cave from the scenario.
:::

:::entry gatewarden
The gatewarden studies you for a long time.

:::choices
If you have {{Ledger Found}} -> warden-trusts
If you have {{Ashmarked}} and not {{Ledger Found}} -> warden-fears
Otherwise -> warden-waits
:::
:::

:::entry warden-trusts
You show her the ledger and the burned initial. She nods, unhooks a seal of black iron from her belt, and puts it in your hand. "The Gate will know this."

:::gain Gatewarden's Seal
:::

:::entry warden-fears
She sees the ash in your hair and steps back with her hand on her sword. "You're already hers." She lets you pass, but won't help you.
:::

:::entry warden-waits
"Come back when you know what you're fighting," she says. You go around, the long way. Each character discards a card.
:::

:::entry road-won
The <<Ash Drake>> falls into the gorge, and the road to the Cinder Gate lies open. Each character gets a hero point.
:::

:::entry road-lost
You reach the Gate exhausted, by the long way round. During the next scenario, the hourglass starts with 2 fewer blessings.
:::

:::entry seal-opens
The black iron seal grows warm in your hand, and the Gate's fire bends away from you. You may close the Cinder Gate without attempting the check to close it.
:::

:::entry wheel-stopped
The great wheel groans and stops, and the fire on its paddles hisses out in the millrace. Each character may recharge a card.
:::

:::entry rubble-cleared
Under the fallen beams is a crate of torches, each stamped with a crown of flames. Someone planned this fire. Examine the top card of the Mill; you may put it on the bottom.
:::

:::entry safe-crossing
A rider in Corvin's colors waves you downstream to a ford nobody else knows. "He pays his debts," the rider says. You defeat the Collapsed Bridge.
:::

:::entry bolt-echo
The Gate drinks the fire of your spell and roars it back at you. Each local character suffers 1 Fire damage, but the difficulty of the next check to defeat the Cinder Queen this scenario is reduced by 2.
:::

:::entry oil-fire
You pour the oil across the tower floor and throw a torch after it. Each local character suffers 1 Fire damage. Then you may close the Watchtower without attempting the check to close it.
:::

:::entry watch-joins
The watch captain looks you over. "Ten of us left, and the mill still smoking. Take who you need." If you have {{Miller's Friend}}, draw a new blessing.
:::

:::entry pitch-scent
Pitch noses at a loose flagstone and won't leave it alone. Under it is a tin of lamp oil and a scrap of map. Examine the top 2 cards of the Watchtower and put them back in any order.
:::

:::entry ledger-signs
Ash settles on the ledger's open page and spells out a date in the margin. Each character may examine the top card of their location.
:::

:::entry corvin-again
Corvin grins from the shadows. "Told you I'd be back." If you have {{Corvin's Debt}}, he tips his hat and leaves: choose a different story bane instead.
:::

:::entry ending-home
The Ember Crown cracks and goes dark. You carry the pieces home to Hollowmere, where the mill wheel turns again and the miller has a seat for you by the fire. The ledgers are burned, and this time nobody minds.

**The End.** Each character gets a hero point.
:::

:::entry ending-crown
The Ember Crown cracks and goes dark, but nobody is waiting for you back home. You keep one ember in a lantern, just in case the Queen comes back.

**The End.**
:::

:::entry ending-ash
The Cinder Queen lifts the Ember Crown, and the valley goes grey. You escape with your lives and little else. Somewhere in the ash, a ledger is still being written.

**The End.** Try again: start this adventure again and clear the keyword sheet.
:::
`
