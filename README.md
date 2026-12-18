# PACG Card Creator

Source of https://editor.pacg.fans, a browser tool for making your own Pathfinder Adventure Card Game cards, storybooks and journals. First and second edition.

Everything runs in your browser. There's no backend and nothing you make is uploaded.

## About this repo

This is the code behind the site, here for anyone curious how it works. I update it from time to time, one commit per version, so the site can be a bit ahead.

Found a bug? Open an issue. Say what you did, what happened, and which version you're on (click the version next to the title, then "Copy version"). A saved set file helps if the bug is about a card.

Know how to fix it? Put that in the issue too, it works better here than a pull request.

## Run it

Needs Node 24+ and pnpm.

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173. Other scripts: `pnpm test`, `pnpm check`, `pnpm build`.

## Card frames

The frames in `public/templates/pacg2e` come from the free Pathfinder Adventure Card Game blank templates on DriveThruRPG. They belong to Paizo and aren't covered by the MIT license. This project follows Paizo's [Community Use Policy](https://paizo.com/licenses/communityuse). "Open 2e" and the first edition cards don't use them, those are drawn in code. The Open 2e textures in `public/templates/open2e` are made from CC0 images.

## Where things are

- `src/templates`: card layouts. `openFrames.ts` draws the Open 2e frames, the `firstEdition*` files draw 1e cards.
- `src/render`: text, checks and images on the canvas.
- `src/storybook`: storybooks and journals.
- `src/io`: saving, set files, CSV, backups.
- `src/export`: PNG and PDF.
- `examples`: sample files to import.

## Legal

The code is MIT licensed, see [LICENSE](LICENSE). That doesn't cover Paizo trademarks or the card frames.

PACG Card Creator uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo's Community Use Policy ([paizo.com/licenses/communityuse](https://paizo.com/licenses/communityuse)). We are expressly prohibited from charging you to use or access this content. PACG Card Creator is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit paizo.com.
