<div align="center">

<img src="app/icon.png" width="130" alt="Vroomlet, a small red toy car with a yellow ball on its antenna">

# Vroomlet

### A little vroom for your desktop

A tiny remote-control car that drives after your mouse.

![Windows 10 and 11](https://img.shields.io/badge/Windows-10%20%7C%2011-4fb3ff?style=flat-square)
![Made with Electron and three.js](https://img.shields.io/badge/made%20with-Electron%20%2B%20three.js-ff8fc0?style=flat-square)
[![Buy me a coffee](https://img.shields.io/badge/buy%20me%20a-coffee-ffdd00?style=flat-square&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/lunaequinx)
![MIT licence](https://img.shields.io/badge/licence-MIT-4fd6a8?style=flat-square)

<img src="docs/vroomlet.gif" width="800" alt="Vroomlet chases the mouse pointer, hops with hearts, drinks a fuel can, holds up a Drink water sign, gets dizzy and falls asleep">

</div>

## Meet Vroomlet

Vroomlet drives over whatever you're doing without getting in the way: your clicks go straight through it, except when you pick it up. When you stop, it turns round, looks at you and blinks. Its antenna wobbles with every start, stop and corner.

<table>
<tr>
<td align="center" width="33%"><img src="docs/happy.png" width="220" alt="Vroomlet hopping with hearts"><br><b>Happy</b><br>Shake the mouse gently</td>
<td align="center" width="33%"><img src="docs/dizzy.png" width="220" alt="Vroomlet with stars around its roof"><br><b>Dizzy</b><br>Shake the mouse hard</td>
<td align="center" width="33%"><img src="docs/sleep.png" width="220" alt="Vroomlet asleep with a drooping antenna"><br><b>Asleep</b><br>Leave the mouse still for 15 seconds</td>
</tr>
<tr>
<td align="center"><img src="docs/fuel.png" width="220" alt="Vroomlet drinking from an orange fuel can"><br><b>Thirsty</b><br>Drop a fuel can for a turbo boost</td>
<td align="center"><img src="docs/battery.png" width="220" alt="A tired Vroomlet under a low battery sign"><br><b>Tired</b><br>Your laptop battery is at 20% or less</td>
<td align="center"><img src="docs/break.png" width="220" alt="Vroomlet holding a sign that says Time to stretch"><br><b>Caring</b><br>Reminds you to take a break</td>
</tr>
</table>

## Let him explore

<div align="center">
<img src="docs/explore.gif" width="800" alt="Vroomlet drives along the top of the taskbar, hops, looks around, wanders off and takes a nap">
</div>

Choose **Explore by himself** and Vroomlet does his own thing. He drives along the top of your taskbar, wanders around, visits your other screens and naps when he feels like it. Shake the mouse to call him over.

## Pick him up

<div align="center">
<img src="docs/pickup.png" width="260" alt="Vroomlet dangling in the air with wide eyes, held by the mouse">
</div>

Choose **Park** or **Explore by himself**, then drag him with the mouse. (While he's exploring, move the pointer to him and he'll stop and look at you.) He dangles, kicks his wheels and lands with a bounce wherever you let go, even on another screen.

## Pick a colour

<div align="center">
<img src="docs/colours.png" width="800" alt="Vroomlet in cherry red, sky blue, mint, bubblegum pink and sunny yellow">
</div>

## Install

1. Download `Vroomlet-windows.zip` from the **Releases** section of this page.
2. Right-click the zip and choose **Extract All**.
3. Open the folder and double-click `Vroomlet.exe`.

**Seeing "Windows protected your PC"?** That appears because the app isn't code-signed. If you downloaded it from this page, click **More info**, then **Run anyway**.

Keep the files in that folder together. To remove Vroomlet, turn off **Start with Windows** in its menu if you switched it on, quit, and delete the folder.

## Controls

Vroomlet's icon sits near the clock, sometimes under the **^** arrow.

| Do this | What happens |
|---|---|
| Left-click the icon | Drops a fuel can on a random screen (up to 5 at once) |
| Right-click the icon | Opens the menu |
| Drag Vroomlet while he's parked or exploring | Picks him up and moves him |
| Shake the mouse while he's exploring | Calls him over |

From the menu you can choose whether he follows, explores or parks, change his colour and size, set break reminders (every 30 minutes, hour or 2 hours, or off), start it with Windows, or quit.

## Privacy

Vroomlet has no accounts, tracking or network features. (The coffee link in the menu just opens your browser.) It reads the mouse position, the battery level, and how long the PC has been idle (for break reminders). It doesn't read your keyboard or screen, and the only clicks it sees are the ones on Vroomlet himself while he's parked or exploring. Your settings are saved in one small file on your PC.

## Build it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm start          # run it
npm run package    # make dist/Vroomlet-win32-x64/Vroomlet.exe
```

| File | What's inside |
|---|---|
| `src/car.js` | The car, its driving, antenna and moods |
| `main.js` | The see-through window, icon menu and break timer |
| `test/` | Checks for moods, exploring, picking up and using two screens |
| `tools/` | Makes the pictures on this page (`npm run media`, needs Python and Pillow) |

Everything is drawn in code, so there are no image files to edit. To add a colour, put it in `COLORS` in `src/car.js` and in the colour menu in `main.js`.

## Support

Vroomlet is free. If he makes you smile, you can [buy me a coffee](https://buymeacoffee.com/lunaequinx) ☕

## Credits

Inspired by desktop pets like Neko and [Cat Cursor](https://catcursor.org). Vroomlet's design and code are original. Built with [Electron](https://www.electronjs.org) and [three.js](https://threejs.org).

## Licence

[MIT](LICENSE)
