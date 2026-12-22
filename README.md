# Swan pond

A pixel-art pond that fades into the page around it. Click it, or press Space or Enter, to add a swan. It honks. The pond is bright during your day and moody at night.

Live at <https://ericliswan.github.io/web-swan-pond/>.

![Swans dropping into the pond by day, then night falling and fireflies coming out](docs/pond.gif)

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
