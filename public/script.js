const socket = io();
const joinScreen = document.getElementById('join-screen');
const videoScreen = document.getElementById('video-screen');
const joinBtn = document.getElementById('join-btn');
const roomInput = document.getElementById('room-input');
const localVideo = document.getElementById('local-video');
const remoteVideo = document.getElementById('remote-video');
const micBtn = document.getElementById('mic-btn');
const cameraBtn = document.getElementById('camera-btn');
const leaveBtn = document.getElementById('leave-btn');
const statusMsg = document.getElementById('status-msg');

let localStream;
let remoteStream;
let peerConnection;
let roomId;

const rtcConfig = {
    iceServers: [
        {
            urls: 'stun:stun.l.google.com:19302'
        }
    ]
};

// Check for secure context
if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    alert('Security Warning: Camera access requires HTTPS. Please use the LocalTunnel URL provided or setup HTTPS.');
}

const shareLink = document.getElementById('share-link');
const copyBtn = document.getElementById('copy-btn');

// Fetch and display IP link
fetch('/api/ip')
    .then(res => res.json())
    .then(data => {
        const link = `https://${data.ip}:8443`;
        shareLink.innerText = link;

        copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(link).then(() => {
                const originalText = shareLink.innerText;
                shareLink.innerText = 'Copied!';
                setTimeout(() => {
                    shareLink.innerText = originalText;
                }, 1000);
            });
        });
    })
    .catch(err => {
        console.error('Failed to fetch IP:', err);
        shareLink.innerText = 'Error loading link';
    });

joinBtn.addEventListener('click', async () => {
    roomId = roomInput.value;
    if (!roomId) return alert('Please enter a room ID');

    joinScreen.classList.add('hidden');
    videoScreen.classList.remove('hidden');

    await startLocalStream();
    socket.emit('join-room', roomId);
});

async function startLocalStream() {
    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Media API not available (Secure context required)');
        }
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localVideo.srcObject = localStream;
    } catch (err) {
        console.error('Error accessing media devices:', err);
        alert(`Could not access camera/microphone: ${err.message}. Ensure you are using HTTPS.`);
    }
}

socket.on('user-connected', async (userId) => {
    console.log('User connected:', userId);
    statusMsg.innerText = 'Connecting...';
    await createPeerConnection(userId);
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    socket.emit('offer', { target: userId, sdp: offer, sender: socket.id });
});

socket.on('offer', async (payload) => {
    console.log('Received offer from:', payload.sender);
    statusMsg.innerText = 'Connecting...';
    await createPeerConnection(payload.sender);
    await peerConnection.setRemoteDescription(payload.sdp);
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    socket.emit('answer', { target: payload.sender, sdp: answer, sender: socket.id });
});

socket.on('answer', async (payload) => {
    console.log('Received answer from:', payload.sender);
    await peerConnection.setRemoteDescription(payload.sdp);
    statusMsg.classList.add('hidden');
});

socket.on('ice-candidate', async (payload) => {
    if (peerConnection) {
        await peerConnection.addIceCandidate(payload.candidate);
    }
});

async function createPeerConnection(targetId) {
    peerConnection = new RTCPeerConnection(rtcConfig);

    remoteStream = new MediaStream();
    remoteVideo.srcObject = remoteStream;

    localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStream);
    });

    peerConnection.ontrack = (event) => {
        event.streams[0].getTracks().forEach(track => {
            remoteStream.addTrack(track);
        });
    };

    peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            console.log('Sending ICE candidate');
            socket.emit('ice-candidate', { target: targetId, candidate: event.candidate });
        }
    };

    peerConnection.onconnectionstatechange = () => {
        console.log('Connection state change:', peerConnection.connectionState);
        if (peerConnection.connectionState === 'connected') {
            statusMsg.innerText = 'Connected!';
            setTimeout(() => statusMsg.classList.add('hidden'), 2000);
        } else if (peerConnection.connectionState === 'disconnected' || peerConnection.connectionState === 'failed') {
            statusMsg.innerText = 'Peer disconnected';
            statusMsg.classList.remove('hidden');
            remoteVideo.srcObject = null;
        }
    };
}

let candidateQueue = [];

socket.on('ice-candidate', async (payload) => {
    if (peerConnection && peerConnection.remoteDescription) {
        try {
            await peerConnection.addIceCandidate(payload.candidate);
            console.log('Added ICE candidate');
        } catch (e) {
            console.error('Error adding received ice candidate', e);
        }
    } else {
        console.log('Queueing ICE candidate');
        candidateQueue.push(payload.candidate);
    }
});

// Update createPeerConnection to process queue after remote desc
const originalSetRemoteDescription = RTCPeerConnection.prototype.setRemoteDescription;
RTCPeerConnection.prototype.setRemoteDescription = async function (description) {
    await originalSetRemoteDescription.call(this, description);
    console.log('Remote description set, processing queue');
    while (candidateQueue.length) {
        try {
            await this.addIceCandidate(candidateQueue.shift());
            console.log('Added queued ICE candidate');
        } catch (e) {
            console.error('Error adding queued ice candidate', e);
        }
    }
};

// Controls
let isAudioMuted = false;
let isVideoOff = false;

micBtn.addEventListener('click', () => {
    isAudioMuted = !isAudioMuted;
    localStream.getAudioTracks()[0].enabled = !isAudioMuted;
    micBtn.classList.toggle('active');
    const icon = micBtn.querySelector('i');
    icon.className = isAudioMuted ? 'fa-solid fa-microphone-slash' : 'fa-solid fa-microphone';
});

cameraBtn.addEventListener('click', () => {
    isVideoOff = !isVideoOff;
    localStream.getVideoTracks()[0].enabled = !isVideoOff;
    cameraBtn.classList.toggle('active');
    const icon = cameraBtn.querySelector('i');
    icon.className = isVideoOff ? 'fa-solid fa-video-slash' : 'fa-solid fa-video';
});

leaveBtn.addEventListener('click', () => {
    window.location.reload();
});
