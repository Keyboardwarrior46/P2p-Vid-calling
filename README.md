# P2P Video Calling Application (WebRTC)

A real-time Peer-to-Peer (P2P) video calling application built using **Node.js**, **Socket.io**, and **WebRTC**. This application enables users to join rooms and establish video calls with others across devices on the same network or over the internet (with appropriate STUN/TURN configuration).

## Features

*   **Real-time Video & Audio**: High-quality streaming using native WebRTC APIs.
*   **Room-based Calling**: Users join unique room IDs to connect.
*   **Multi-Device Support**: Optimized for connecting devices on the same network (LAN).
*   **Shareable Links**: Auto-generates shareable links with the host's IP address.
*   **Interactive Controls**: Toggle microphone and camera, and leave call functionality.
*   **Responsive Design**: Clean and functional UI.

## Prerequisites

*   **Node.js**: v14.0.0 or higher
*   **npm**: (Node Package Manager)

## Installation

1.  **Clone the repository** (or download the source code):
    ```bash
    git clone <repository-url>
    cd <project-directory>
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

## Usage

### 1. Start the Server

Run the application server using Node.js:

```bash
node server.js
```

The server will start and listen on port **3000** (default).
Terminal Output:
```
listening on http://0.0.0.0:3000
```

### 2. Accessing the Application

#### Localhost (Same Device)
Open your browser and navigate to:
[http://localhost:3000](http://localhost:3000)

#### Network (Other Devices)
To connect from another device (e.g., a phone) on the same Wi-Fi/LAN:

1.  Open the app on your host computer (localhost).
2.  Look for the **"Share this link"** section on the join screen.
3.  The app will display a link like `https://<YOUR-IP>:8443`.
    *   *Note: The application's copy link feature currently assumes you are serving via HTTPS on port 8443 (common for Nginx proxies).*
    *   If you are running directly on port 3000 without a proxy, you will need to manually use `http://<YOUR-IP>:3000` on the other device.

> **⚠️ Important Security Note (HTTPS):**
> Modern browsers (Chrome, Safari, Edge) generally block Camera/Microphone access on **insecure (HTTP)** origins unless it is `localhost`.
> *   **To test on LAN via HTTP:** You may need to configure your browser to treat the IP as secure (e.g., via `chrome://flags/#unsafely-treat-insecure-origin-as-secure`).
> *   **Recommended:** Set up a reverse proxy (like Nginx) with SSL to serve the app over HTTPS.

### 3. Making a Call

1.  **Join a Room**: Enter a unique Room ID (e.g., `room1`) and click **"Join Call"**.
2.  **Connect Peer**: Open the app on the second device, enter the **exact same Room ID**, and click **"Join Call"**.
3.  **Video Chat**: Once both peers join, the video connection should establish automatically.

## File Structure

```
├── public/
│   ├── index.html        # Main user interface
│   ├── script.js         # Frontend WebRTC & Socket.io logic
│   ├── style.css         # Main application styles
│   └── share-styles.css  # Styles for the share link component
├── server.js             # Node.js server & signaling logic
├── package.json          # Project dependencies
└── README.md             # Project documentation
```

## Technologies

*   **Frontend**: HTML5, CSS3, Vanilla JavaScript
*   **Backend**: Node.js, Express.js
*   **Real-time Communication**: Socket.io (Signaling), WebRTC (Media Stream)
