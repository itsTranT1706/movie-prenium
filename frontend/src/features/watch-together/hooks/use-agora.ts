import { useState, useEffect, useRef, useCallback } from 'react';
import type { IAgoraRTCClient, ICameraVideoTrack, IMicrophoneAudioTrack } from 'agora-rtc-sdk-ng';

interface UseAgoraReturn {
  agoraClient: IAgoraRTCClient | null;
  localTracks: {
    videoTrack: ICameraVideoTrack | null;
    audioTrack: IMicrophoneAudioTrack | null;
  };
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  remoteUsers: any[];
  networkQualities: Record<string, number>;
  joinUsers: (channelName: string, token: string, uid: number) => Promise<void>;
  leaveChannel: () => void;
  toggleAudio: (enabled: boolean) => Promise<void>;
  toggleVideo: (enabled: boolean) => Promise<void>;
  setLocalTracks: (tracks: { videoTrack: ICameraVideoTrack | null; audioTrack: IMicrophoneAudioTrack | null }) => void;
}

export function useAgora(): UseAgoraReturn {
  const [agoraClient, setAgoraClient] = useState<IAgoraRTCClient | null>(null);
  const [localTracks, setLocalTracks] = useState<{
    videoTrack: ICameraVideoTrack | null;
    audioTrack: IMicrophoneAudioTrack | null;
  }>({ videoTrack: null, audioTrack: null });
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [remoteUsers, setRemoteUsers] = useState<any[]>([]);
  const [networkQualities, setNetworkQualities] = useState<Record<string, number>>({});

  const localTracksRef = useRef(localTracks);
  useEffect(() => { localTracksRef.current = localTracks; }, [localTracks]);

  // Initialize Agora client
  useEffect(() => {
    let client: IAgoraRTCClient;
    import('agora-rtc-sdk-ng').then((AgoraRTCModule) => {
      const AgoraRTC = AgoraRTCModule.default;
      client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
      setAgoraClient(client);
    });

    return () => {
      const tracks = localTracksRef.current;
      try { if (tracks.videoTrack) tracks.videoTrack.close(); } catch {}
      try { if (tracks.audioTrack) tracks.audioTrack.close(); } catch {}
    };
  }, []);

  // Agora event listeners
  useEffect(() => {
    if (!agoraClient) return;

    const handleUserPublished = async (user: any, mediaType: 'audio' | 'video') => {
      await agoraClient.subscribe(user, mediaType);
      if (mediaType === 'video') {
        setRemoteUsers(prev => [...prev.filter(u => u.uid !== user.uid), user]);
      }
      if (mediaType === 'audio') {
        user.audioTrack?.play();
      }
    };

    const handleUserUnpublished = (user: any) => {
      setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
    };

    const handleUserLeft = (user: any) => {
      setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
    };

    agoraClient.on('user-published', handleUserPublished);
    agoraClient.on('user-unpublished', handleUserUnpublished);
    agoraClient.on('user-left', handleUserLeft);

    return () => {
      agoraClient.off('user-published', handleUserPublished);
      agoraClient.off('user-unpublished', handleUserUnpublished);
      agoraClient.off('user-left', handleUserLeft);
    };
  }, [agoraClient]);

  const joinUsers = useCallback(async (channelName: string, token: string, uid: number) => {
    if (!agoraClient) return;

    await agoraClient.join(
      (process.env.NEXT_PUBLIC_AGORA_APP_ID || '').trim(),
      channelName,
      token,
      uid,
    );

    agoraClient.on('network-quality', (stats) => {
      const downlink = stats.downlinkNetworkQuality;
      const uplink = stats.uplinkNetworkQuality;
      const localScore = Math.max(downlink, uplink);
      setNetworkQualities(prev => ({ ...prev, [String(uid)]: localScore }));
    });

    const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;

    try {
      const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks(
        { encoderConfig: 'music_standard' },
        {
          encoderConfig: {
            width: 640,
            height: 480,
            frameRate: 15,
            bitrateMin: 400,
            bitrateMax: 1000,
          },
        },
      );

      setLocalTracks({ audioTrack, videoTrack });
      await agoraClient.publish([audioTrack, videoTrack]);
    } catch (trackError: any) {
      if (trackError.code === 'PERMISSION_DENIED' || trackError.message?.includes('Permission denied')) {
        alert('Vui lòng cho phép truy cập camera và microphone trong trình duyệt của bạn!');
      } else if (trackError.code === 'DEVICE_NOT_FOUND') {
        alert('Không tìm thấy camera hoặc microphone. Vui lòng kiểm tra thiết bị của bạn.');
      } else {
        alert('Không thể khởi tạo camera/microphone: ' + trackError.message);
      }
    }
  }, [agoraClient]);

  const leaveChannel = useCallback(() => {
    if (agoraClient) {
      try { agoraClient.leave(); } catch {}
      const tracks = localTracksRef.current;
      try { if (tracks.videoTrack) tracks.videoTrack.close(); } catch {}
      try { if (tracks.audioTrack) tracks.audioTrack.close(); } catch {}
      setLocalTracks({ videoTrack: null, audioTrack: null });
      setRemoteUsers([]);
    }
  }, [agoraClient]);

  const toggleAudio = useCallback(async (enabled: boolean) => {
    try {
      if (localTracks.audioTrack) {
        await localTracks.audioTrack.setEnabled(enabled);
        setIsAudioEnabled(enabled);
      }
    } catch (error) {
      console.error('Error toggling audio:', error);
    }
  }, [localTracks.audioTrack]);

  const toggleVideo = useCallback(async (enabled: boolean) => {
    try {
      if (localTracks.videoTrack) {
        await localTracks.videoTrack.setEnabled(enabled);
        setIsVideoEnabled(enabled);
      }
    } catch (error) {
      console.error('Error toggling video:', error);
    }
  }, [localTracks.videoTrack]);

  return {
    agoraClient,
    localTracks,
    isVideoEnabled,
    isAudioEnabled,
    remoteUsers,
    networkQualities,
    joinUsers,
    leaveChannel,
    toggleAudio,
    toggleVideo,
    setLocalTracks,
  };
}