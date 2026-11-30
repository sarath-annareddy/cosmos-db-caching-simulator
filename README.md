# Interactive Cosmos DB Caching Simulator

A responsive, dependency-free browser app to accompany the LinkedIn article **Beyond Request Units: Architecting an Intelligence for Azure Cosmos DB Optimizations**.

## Quick start

Open `index.html` in a modern browser. The application requires no server, API keys, build process, package manager, or internet connection (apart from the optional documentation links).

## Deploy to GitHub Pages

1. Create a **public** GitHub repository, for example `cosmos-db-caching-simulator`.
2. Upload the files from **inside this folder** to the repository **root**: `index.html`, `styles.css`, `app.js`, `README.md`, and `LICENSE`.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Choose the `main` branch and `/(root)`, then save.
6. After GitHub publishes your site, its address will resemble `https://YOUR-USERNAME.github.io/cosmos-db-caching-simulator/`.
7. Put that URL below a screenshot of the simulator in your LinkedIn Article.

GitHub Pages requires `index.html` at the published root, so **do not upload the ZIP itself as your web app**. Extract it, then upload these files.

## Features

- Daily read demand, RU/read, hit ratio, document read rate and mutation rate sliders.
- Consistency-sensitive policy selection: authoritative / bounded / eventual.
- Optional refresh read overhead.
- Live baseline, avoided, remaining and net read-RU calculations.
- Comparative bars, policy recommendation, and highlighted architectural decision graph.
- Copyable text summary for sharing.
- Responsive layout, keyboard-accessible native controls, and no external dependencies.

## Equations

- Baseline read RUs = daily read requests × average RU per read
- Cache-served reads = daily read requests × assumed cache-hit ratio
- Avoided read RUs = cache-served reads × average RU per read
- Remaining read RUs = (daily requests − cache-served reads + extra refresh reads) × RU per read
- Net read-RU reduction % = (baseline − remaining) / baseline × 100

## Important limitations

This is an illustrative **read-demand model**, not a Cosmos DB billing calculator or Azure cost predictor. Provisioned throughput can depend on peak rather than average use; writes, retries, partition constraints, cache and CDC infrastructure costs, Redis costs and stale reads are outside the calculation.

The MongoDB API change-stream behavior is not identical to Cosmos DB for NoSQL change feed. This app does not connect to either service.

Classifications use demonstration thresholds (100 reads/minute and 1 mutation/minute per document); they are not industry standards. The policy recommendation and global hit-rate assumptions are deliberately independent. For a workload where all reads require authoritative validation, set hit rate to zero.

## License

MIT; see `LICENSE`.
