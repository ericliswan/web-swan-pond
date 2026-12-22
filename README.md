# Swan pond

A pixel-art pond that fades into the page around it. Click it, or press Space or Enter, to add a swan. It's bright during your day and moody at night.

Live at <https://ericliswan.github.io/web-swan-pond/>.

![The pond by day, with swans, lily pads and mossy rocks](docs/target-day.png)

This picture is the look being built towards. The site is still in progress, and [ROADMAP.md](ROADMAP.md) shows how far along it is.

## Run it

You need Python 3 and a browser with WebGL2.

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>. There is nothing to install or build.

To run the tests, use Node 22.7 or newer:

```
node --test
```
