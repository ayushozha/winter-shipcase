# Shipcase

Review a batch of hackathon entries locally. Spot a missing film, reused repository or unsupported submission claim before handing the list to your team.

[Open Shipcase](https://winterlabs.srv1165436.hstgr.cloud/shipcase/) · [Watch the 56-second film](https://winterlabs.srv1165436.hstgr.cloud/shipcase/watch.html) · [Read the project notes](projects/shipcase/README.md)

[![Shipcase film poster](projects/shipcase/poster.jpg)](https://winterlabs.srv1165436.hstgr.cloud/shipcase/watch.html)

Built for [Beyond Tomorrow Summit Chapter 2](https://unstop.com/hackathons/beyond-tomorrow-summit-chapter-2-datanovathon-1874525). OpenAI Codex developed the project and tests at Ayush Ojha’s request. See the [full credits and limitations](projects/shipcase/README.md) for the methods, data and tools used.

## Run locally

Use Node.js 22 or newer and Python 3.12 from the repository root. The browser build uses Node's built-in modules.

```sh
npm test
npm run build
npm start
```

Open [the local app](http://127.0.0.1:8090/shipcase/). The server binds to loopback. The film streams from Winter Labs.

## Browser checks

In a Python virtual environment, run these commands after the build. The test starts its own server for desktop and mobile checks.

```sh
python -m pip install -r test/requirements.txt
python -m playwright install chromium
python test/flows.py shipcase
```

To test the hosted app and film playback, run `python test/flows.py shipcase --url https://winterlabs.srv1165436.hstgr.cloud --video`.

## Source and film

The [application source](projects/shipcase/) matches the [deployed project snapshot](https://github.com/ayushozha/winter-labs-2026/tree/8819027c0eea3c352d949bbbc1282263059a45e9/projects/shipcase/) byte for byte. The per-project build and test runner are adapted for this repository.

The [Motion Studio composition](https://github.com/ayushozha/winter-labs-2026/tree/8819027c0eea3c352d949bbbc1282263059a45e9/motion/shipcase) includes the creative brief and render checks. [Download the MP4](https://winterlabs.srv1165436.hstgr.cloud/films/shipcase.mp4) or read the [captions](projects/shipcase/captions.vtt). The film’s SHA-256 digest is `7879f6d541adea467b24b5674aacf251b45006cca20c3bb352a0e33f6cac96a9`.
