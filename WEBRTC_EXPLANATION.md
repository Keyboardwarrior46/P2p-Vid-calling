# How WebRTC Works (Local Network & Offline)

This document explains the technical flow of Peer-to-Peer (P2P) video calling and how it functions specifically on a local network (LAN), even without an active internet connection.

## 1. The Core Concept: Signaling

WebRTC (Web Real-Time Communication) allows browsers to send data (video/audio) directly to each other. However, before they can talk directly, they need to find each other. This discovery process is called **Signaling**.

In this application, **Socket.io** (running on the Node.js server) acts as the Signaling mechanism.

### The Signaling Flow ("The Handshake")
Imagine two people (Peer A and Peer B) trying to call each other.

1.  **Join Room**: Both peers connect to the Node.js server and join the same "Room" (e.g., `room1`). The server groups them together.
2.  **Offer**: Peer A (the caller) creates an "Offer". This contains:
    *   **SDP (Session Description Protocol)**: Technical details about Peer A's capabilities (video codecs, audio settings, etc.).
    *   Peer A sends this Offer to the Server ➔ Server sends it to Peer B.
3.  **Answer**: Peer B receives the Offer, sets it as the "Remote Description", and creates an "Answer" (their own SDP).
    *   Peer B sends this Answer to the Server ➔ Server sends it to Peer A.
4.  **Connection**: Once both peers agree on the SDP settings, the "media pipeline" is technically prepared, but they still don't know *where* to send the data (IP addresses).

## 2. ICE Candidates (Finding the Path)

To find the network path to send video packets, WebRTC uses protocol called **ICE (Interactive Connectivity Establishment)**.

As soon as `startLocalStream()` runs, the browser asks the operating system: *"What are my network interfaces?"*

The browser generates "Candidates" (potential connection paths):
1.  **Host Candidates** (High Priority): These are your direct local IP addresses (e.g., `192.168.1.105`).
2.  **Srflx Candidates** (Server Reflexive): Public IP addresses discovered by asking a STUN server (used for traversing the internet).
3.  **Relay Candidates**: Using a TURN server (not used in this simplified app).

### How it works on a Local Network (No Internet)

When you are on a Local Area Network (LAN) without internet:

1.  **STUN Fails (Gracefully)**: The code defines `stun:stun.l.google.com:19302`. If disconnected from the internet, the browser tries to reach this Google server and fails (times out).
2.  **Host Candidates Succeed**: Crucially, **Host Candidates do not require internet**. The browser simply looks at its own network card and sees its local IP (e.g., `192.168.1.50`).
3.  **Exchange**:
    *   Peer A tells the Signaling Server: *"Hey, I can be reached at `192.168.1.50` UDP."*
    *   The Server (which is also local, e.g., on `192.168.1.50:3000`) passes this message to Peer B.
    *   Peer B receives it and tries to ping that IP.
4.  **Direct Connection**: Since Peer B is on the same network (e.g., `192.168.1.51`), it can directly reach `192.168.1.50`. The router switches the packets locally.

**Conclusion**: The "internet" is only needed for the STUN server to find your *Public* IP. If you only want to talk to someone in the same house (LAN), the **Host Candidate** (Local IP) is all you need, and the STUN failure is ignored.

## 3. The P2P Connection (Media Flow)

Once the "Handshake" (Signaling) is done and the "Path" (ICE) is found:

1.  **Peer-to-Peer**: Video and Audio data flows **directly** from Peer A's device to Peer B's device.
2.  **Server Idle**: The Node.js server is no longer involved in the media transfer. It only sits idle waiting for signaling events (like "User Disconnected").
3.  **Efficiency**: This is why WebRTC is fast; data takes the shortest path across your living room router, rather than bouncing off a server in the cloud.

## Summary Diagram

```mermaid
sequenceDiagram
    participant Peer A (192.168.1.5)
    participant Server (192.168.1.5:3000)
    participant Peer B (192.168.1.6)

    Note over Peer A, Peer B: PHASE 1: SIGNALING (Via Server)
    Peer A->>Server: Join Room "Room1"
    Peer B->>Server: Join Room "Room1"
    Peer A->>Server: Send OFFER (SDP)
    Server->>Peer B: Forward OFFER
    Peer B->>Server: Send ANSWER (SDP)
    Server->>Peer A: Forward ANSWER

    Note over Peer A, Peer B: PHASE 2: DISCOVERY (ICE)
    Peer A->>Peer A: "My Local IP is 192.168.1.5" (Host Candidate)
    Peer A->>Server: Send Candidate (192.168.1.5)
    Server->>Peer B: Forward Candidate
    Peer B->>Peer B: "I can reach 192.168.1.5 directly!"

    Note over Peer A, Peer B: PHASE 3: P2P MEDIA
    Peer A-->>Peer B: [VIDEO / AUDIO STREAM]
    Note right of Peer A: Data flows purely via local router
    Note left of Peer B: Server is NOT involved in video
```
