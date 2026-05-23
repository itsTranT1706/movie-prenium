# Implementation Plan: Watch Together

## Overview

This implementation plan breaks down the Watch Together feature into discrete, manageable tasks. The approach follows an incremental development strategy: starting with database schema and domain entities, building up through use cases and infrastructure adapters, and finally implementing the frontend UI. Each task builds upon previous work, ensuring continuous integration and early validation of core functionality.

## Tasks

- [x] 1. Database Schema and Migrations
  - Create Prisma schema for WatchTogetherRoom, WatchTogetherParticipant, and WatchTogetherMessage models
  - Add enums for RoomVisibility, RoomStatus, ParticipantRole, and MessageType
  - Update User model to include relations to watch together tables
  - Generate and run Prisma migration
  - _Requirements: 1.1, 1.6, 2.1, 3.1, 6.1_

- [ ] 2. Domain Layer - Entities and Ports
  - [x] 2.1 Create domain entities
    - Implement Room entity with CreateRoomData interface
    - Implement Participant entity with CreateParticipantData interface
    - Implement RoomMessage entity with CreateMessageData interface
    - Define TimelineState (state, videoTime, serverTime, playbackRate)
    - Define PlaybackControl with SYNC action
    - Define PlaybackAction enum (PLAY, PAUSE, SEEK, SYNC)
    - _Requirements: 1.1, 1.5, 2.1, 3.1, 4.1, 4.2, 6.1_

  - [ ]* 2.2 Write property test for room entity
    - **Property 1: Room Creation Uniqueness**
    - **Validates: Requirements 1.1, 1.6**

  - [x] 2.3 Create repository port interfaces
    - Define IRoomRepository with room, participant, and message operations
    - Define IAgoraTokenService for token generation
    - Define IRoomSyncService for WebSocket broadcasting
    - Export port symbols (ROOM_REPOSITORY, AGORA_TOKEN_SERVICE, ROOM_SYNC_SERVICE)
    - _Requirements: 1.1, 1.6, 2.1, 3.1, 4.1, 6.1, 9.1_

- [ ] 3. Infrastructure Layer - Repository Adapter
  - [x] 3.1 Implement Prisma room repository
    - Implement create, findById, findPublicRooms, findByOwnerId methods
    - Implement update, delete, updateSyncState methods
    - Implement participant operations (add, remove, find, update)
    - Implement message operations (create, find, delete)
    - Implement cleanup operations (findInactiveRooms, increment/decrement participant count)
    - _Requirements: 1.1, 1.6, 2.1, 2.2, 3.1, 6.1, 8.4_

  - [ ]* 3.2 Write property test for participant count consistency
    - **Property 4: Participant Count Consistency**
    - **Validates: Requirements 1.6, 2.6, 3.6**

  - [ ]* 3.3 Write unit tests for repository
    - Test room CRUD operations
    - Test participant management
    - Test message persistence
    - _Requirements: 1.1, 2.1, 3.1, 6.1_

- [ ] 4. Infrastructure Layer - Agora Token Service
  - [x] 4.1 Implement Agora token service adapter
    - Install agora-access-token package
    - Implement generateRtcToken for video/audio channels
    - Implement generateRtmToken for messaging
    - Add configuration for AGORA_APP_ID and AGORA_APP_CERTIFICATE
    - _Requirements: 9.1, 9.2, 9.3_

  - [ ]* 4.2 Write property test for Agora token validity
    - **Property 9: Agora Token Validity**
    - **Validates: Requirements 9.1, 9.3**

  - [ ]* 4.3 Write unit tests for token generation
    - Test RTC token generation with different roles
    - Test RTM token generation
    - Test error handling for invalid credentials
    - _Requirements: 9.1, 9.3_

- [ ] 5. Application Layer - DTOs
  - Create CreateRoomDto with validation decorators
  - Create JoinRoomDto with roomId and optional password
  - Create PlaybackControlDto with action, timestamp, and currentTime
  - Create ChatMessageDto with content and type
  - Create ToggleMediaDto for video/audio controls
  - Create ManageParticipantDto for kick/promote operations
  - _Requirements: 1.1, 2.1, 4.1, 6.1_

- [ ] 6. Application Layer - Use Cases
  - [x] 6.1 Implement CreateRoomUseCase
    - Validate movie exists (query movie service)
    - Generate unique Agora channel name
    - Create room with initial sync state
    - Return created room
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ]* 6.2 Write unit tests for CreateRoomUseCase
    - Test successful room creation
    - Test validation errors
    - _Requirements: 1.1, 1.4_

  - [ ] 6.3 Implement JoinRoomUseCase
    - Validate room exists and is not full
    - Check password for private rooms
    - Generate Agora UID (use timestamp-based unique ID)
    - Generate Agora RTC token
    - Add participant to room
    - Increment participant count
    - Return JoinRoomResponse with room, participant, and Agora credentials
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 9.3_

  - [ ]* 6.4 Write property test for private room access control
    - **Property 2: Private Room Access Control**
    - **Validates: Requirements 2.3, 2.4, 12.3**

  - [ ]* 6.5 Write property test for maximum capacity enforcement
    - **Property 6: Maximum Capacity Enforcement**
    - **Validates: Requirements 3.5, 3.6**

  - [ ] 6.6 Implement LeaveRoomUseCase
    - Remove participant from room
    - Decrement participant count
    - Handle ownership transfer if owner leaves
    - Broadcast participant left event
    - _Requirements: 3.4, 8.3_

  - [ ]* 6.7 Write property test for ownership transfer
    - **Property 8: Ownership Transfer on Owner Leave**
    - **Validates: Requirements 8.3**

  - [ ] 6.8 Implement SyncPlaybackUseCase
    - Validate user is owner or moderator
    - Create timeline state with current server timestamp
    - Update room timeline state in database (syncState, videoTime, serverTime, playbackRate)
    - Broadcast timeline state to all participants via sync service
    - _Requirements: 4.1, 4.2, 4.3, 4.5_

  - [ ]* 6.9 Write property test for role-based playback control
    - **Property 8: Role-Based Playback Control**
    - **Validates: Requirements 4.5**

  - [ ]* 6.10 Write property test for timeline state broadcast
    - **Property 3: Timeline State Broadcast**
    - **Validates: Requirements 4.2, 4.3**

  - [ ] 6.10 Implement SendChatMessageUseCase
    - Validate message content (not empty, max length)
    - Create message in database
    - Broadcast message to all participants
    - _Requirements: 6.1, 6.2, 6.3_

  - [ ]* 6.11 Write property test for chat message broadcast
    - **Property 10: Chat Message Broadcast**
    - **Validates: Requirements 6.2**

  - [ ] 6.12 Implement ManageParticipantUseCase
    - Validate user is owner or moderator
    - Support promote to moderator operation
    - Support kick participant operation
    - Broadcast participant updates
    - _Requirements: 3.2, 3.3, 3.4_

  - [ ]* 6.13 Write property test for participant removal cleanup
    - **Property 14: Participant Removal Cleanup**
    - **Validates: Requirements 3.4**

- [ ] 7. Checkpoint - Ensure all tests pass
  - Run all unit tests and property tests
  - Verify database migrations are applied
  - Ask the user if questions arise

- [ ] 8. Infrastructure Layer - WebSocket Gateway
  - [ ] 8.1 Install Socket.IO dependencies
    - Install @nestjs/websockets, @nestjs/platform-socket.io, socket.io
    - Configure WebSocket module in app.module.ts
    - _Requirements: 4.1, 6.2_

  - [ ] 8.2 Implement Socket room sync service adapter
    - Implement IRoomSyncService using Socket.IO server
    - Implement broadcastTimelineSync method (replaces broadcastPlaybackControl)
    - Implement broadcastParticipantJoined method
    - Implement broadcastParticipantLeft method
    - Implement broadcastChatMessage method
    - Implement broadcastRoomClosed method
    - _Requirements: 4.1, 4.2, 4.3, 6.2, 8.2_

  - [x] 8.3 Implement WatchTogetherGateway
    - Set up WebSocket gateway with /watch-together namespace
    - Implement handleConnection with JWT authentication
    - Implement handleDisconnect with cleanup
    - Implement @SubscribeMessage('join-room') handler
    - Implement @SubscribeMessage('leave-room') handler
    - Implement @SubscribeMessage('playback-control') handler (creates timeline state)
    - Implement @SubscribeMessage('chat-message') handler
    - Implement @SubscribeMessage('toggle-media') handler
    - Implement @SubscribeMessage('promote-participant') handler
    - Implement @SubscribeMessage('kick-participant') handler
    - Implement @SubscribeMessage('ping') and emit 'pong' with server timestamp
    - Implement heartbeat sync: broadcast timeline-sync every 3 seconds for active rooms
    - _Requirements: 2.5, 2.6, 3.3, 3.4, 4.1, 4.2, 4.3, 5.3, 5.4, 6.2, 13.1, 13.2_

  - [ ]* 8.4 Write property test for heartbeat sync frequency
    - **Property 4: Heartbeat Sync Frequency**
    - **Validates: Requirements 4.3**

  - [ ]* 8.5 Write integration tests for WebSocket gateway
    - Test join-room event flow
    - Test timeline-sync broadcast
    - Test chat-message broadcast
    - Test participant management events
    - Test ping-pong clock sync
    - _Requirements: 2.5, 4.1, 6.2, 13.1_

- [ ] 9. Infrastructure Layer - REST Controller
  - [ ] 9.1 Implement RoomController
    - Implement POST /rooms endpoint (create room)
    - Implement GET /rooms endpoint (list public rooms with pagination)
    - Implement GET /rooms/:id endpoint (get room details)
    - Implement DELETE /rooms/:id endpoint (close room, owner only)
    - Implement GET /rooms/:id/participants endpoint (list participants)
    - Implement GET /rooms/:id/messages endpoint (get chat history)
    - Add JWT authentication guards
    - _Requirements: 1.1, 2.1, 3.1, 6.1, 8.1, 8.2_

  - [ ]* 9.2 Write unit tests for RoomController
    - Test all endpoints with valid/invalid inputs
    - Test authentication and authorization
    - _Requirements: 1.1, 2.1, 8.1_

- [ ] 10. Infrastructure Layer - Module Configuration
  - Create WatchTogetherModule
  - Register all use cases as providers
  - Bind repository port to Prisma adapter
  - Bind Agora service port to Agora adapter
  - Bind sync service port to Socket adapter
  - Register WatchTogetherGateway
  - Register RoomController
  - Export necessary providers
  - Import WatchTogetherModule in AppModule
  - _Requirements: All_

- [ ] 11. Infrastructure Layer - Scheduled Cleanup Job
  - [ ] 11.1 Implement room cleanup scheduled task
    - Install @nestjs/schedule package
    - Create scheduled job to run every 5 minutes
    - Find rooms with zero participants for > 5 minutes
    - Close and archive inactive rooms
    - _Requirements: 8.4_

  - [ ]* 11.2 Write property test for room cleanup
    - **Property 13: Room Cleanup**
    - **Validates: Requirements 8.4**

- [ ] 12. Checkpoint - Backend Integration Testing
  - Test complete flow: create room → join → sync → chat → leave
  - Verify WebSocket events are properly broadcast
  - Verify database state consistency
  - Ask the user if questions arise

- [ ] 13. Frontend - API Service Layer
  - [ ] 13.1 Create room service
    - Implement createRoom API call
    - Implement getRooms API call (public rooms list)
    - Implement getRoomById API call
    - Implement closeRoom API call
    - Implement getParticipants API call
    - Implement getChatHistory API call
    - _Requirements: 1.1, 2.1, 8.1_

  - [ ]* 13.2 Write unit tests for room service
    - Test API calls with mock responses
    - Test error handling
    - _Requirements: 1.1, 2.1_

- [ ] 14. Frontend - Socket.IO Client Hook
  - [ ] 14.1 Implement useRoomSocket hook
    - Initialize Socket.IO client connection to /watch-together namespace
    - Implement connection/disconnection handling
    - Implement event emitters (join-room, leave-room, playback-control, chat-message, toggle-media, ping)
    - Implement event listeners (room-state, timeline-sync, participant-joined, participant-left, chat-message, room-closed, pong, error)
    - Handle JWT token authentication
    - Handle reconnection logic with exponential backoff
    - _Requirements: 2.5, 4.1, 6.2, 13.1_

  - [ ]* 14.2 Write unit tests for useRoomSocket
    - Test socket connection and disconnection
    - Test event emission and listening
    - Test reconnection logic
    - _Requirements: 2.5, 4.1_

- [ ] 15. Frontend - Clock Synchronization Hook
  - [x] 15.1 Implement useClockSync hook
    - Measure clock offset on socket connection using ping-pong
    - Calculate round-trip time (RTT) and clock offset
    - Store clock offset in state
    - Provide getCorrectedTime() function
    - Re-sync clock every 60 seconds
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [ ]* 15.2 Write property test for clock offset measurement
    - **Property 5: Clock Offset Measurement**
    - **Validates: Requirements 13.1, 13.2, 13.5**

  - [ ]* 15.3 Write unit tests for useClockSync
    - Test ping-pong mechanism
    - Test clock offset calculation
    - Test periodic re-sync
    - _Requirements: 13.1, 13.2, 13.4_

- [ ] 16. Frontend - Timeline Synchronization Hook
  - [x] 16.1 Implement useTimelineSync hook
    - Accept videoElement, timelineState, and getCorrectedTime as parameters
    - Calculate expected video time based on timeline state and elapsed time
    - Calculate drift between actual and expected time
    - Implement drift correction algorithm:
      - Hard seek when |drift| > 500ms
      - Adjust playback rate to 0.95 when drift > 100ms (client ahead)
      - Adjust playback rate to 1.05 when drift < -100ms (client behind)
      - Normal playback rate 1.0 when |drift| < 100ms
    - Sync play/pause state
    - Run sync check every 200ms
    - Return drift value for debugging
    - _Requirements: 4.4, 4.6, 4.7, 4.8, 13.3_

  - [ ]* 16.2 Write property test for drift correction thresholds
    - **Property 6: Drift Correction Thresholds**
    - **Validates: Requirements 4.6, 4.7, 4.8**

  - [ ]* 16.3 Write unit tests for useTimelineSync
    - Test expected time calculation
    - Test drift correction logic
    - Test play/pause sync
    - _Requirements: 4.4, 4.6, 4.7, 4.8_

- [ ] 17. Frontend - Agora RTC Hook
  - [ ] 17.1 Implement useAgoraRTC hook
    - Install agora-rtc-sdk-ng package
    - Initialize Agora RTC client
    - Implement joinChannel with token and UID
    - Implement leaveChannel with cleanup
    - Implement createLocalVideoTrack and createLocalAudioTrack
    - Implement toggleVideo and toggleAudio methods
    - Handle remote user joined/left events
    - Manage remote video/audio tracks
    - Return localTracks, remoteTracks, and control methods
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 9.5_

  - [ ]* 17.2 Write unit tests for useAgoraRTC
    - Test channel join/leave
    - Test local track creation
    - Test remote user handling
    - _Requirements: 5.1, 5.3, 5.4_

- [ ] 18. Frontend - Main Watch Together Hook
  - [x] 18.1 Implement useWatchTogether hook
    - Combine useRoomSocket, useAgoraRTC, useClockSync, and useTimelineSync hooks
    - Manage room state (participants, messages, timelineState)
    - Implement sendPlaybackControl method (creates timeline state with corrected time)
    - Implement sendChatMessage method
    - Implement toggleMedia method
    - Implement promoteParticipant method
    - Implement kickParticipant method
    - Handle timeline-sync socket event and update timelineState
    - Handle all other socket events and update state
    - Synchronize Agora channel join with room join
    - Provide videoRef for timeline sync
    - Return drift and clockOffset for debugging
    - _Requirements: 2.5, 4.1, 4.2, 5.1, 6.2, 13.3_

  - [ ]* 18.2 Write integration tests for useWatchTogether
    - Test complete flow with mocked socket and Agora
    - Test state updates on events
    - Test timeline sync integration
    - _Requirements: 2.5, 4.1, 5.1_

- [ ] 19. Frontend - Room List Components
  - [ ] 19.1 Create RoomList component
    - Display grid of public rooms
    - Show room title, movie poster, participant count
    - Implement pagination
    - Add "Create Room" button
    - Add "Join Room" button for each room
    - _Requirements: 2.1, 2.2_

  - [ ] 19.2 Create CreateRoomDialog component
    - Form with movie selection dropdown
    - Room title input
    - Visibility toggle (public/private)
    - Password input (conditional on private)
    - Max participants input
    - Submit button to create room
    - _Requirements: 1.1, 1.2, 1.3_

  - [ ]* 17.3 Write unit tests for room list components
    - Test room list rendering
    - Test create room form validation
    - _Requirements: 1.1, 2.1_

- [ ] 20. Frontend - Cinema Player Component
  - [ ] 20.1 Create CinemaPlayer component
    - Integrate video player (use existing movie player or HTML5 video)
    - Expose videoRef to parent component for timeline sync
    - Listen to timelineState from useWatchTogether (via props)
    - Emit playback control events when owner/moderator controls player (via callback)
    - DO NOT apply sync logic here (handled by useTimelineSync hook)
    - Implement auto-hide controls after 5 seconds of inactivity
    - Show controls on cursor movement
    - Use dark theme with theater ambiance styling
    - _Requirements: 4.1, 4.2, 4.3, 7.1, 7.2, 7.5, 7.6_

  - [ ]* 20.2 Write unit tests for CinemaPlayer
    - Test control emission
    - Test auto-hide behavior
    - _Requirements: 4.1, 7.5_

- [ ] 21. Frontend - Video Grid Component
  - [ ] 21.1 Create VideoGrid component
    - Display video feeds in a responsive grid or sidebar
    - Render local video track
    - Render remote video tracks for all participants
    - Show placeholder avatar when camera is off
    - Display participant name overlay
    - Support up to 16 video streams
    - Implement minimize/expand toggle
    - _Requirements: 5.2, 5.5, 5.6, 7.3_

  - [ ]* 21.2 Write unit tests for VideoGrid
    - Test video track rendering
    - Test placeholder display
    - Test grid layout with different participant counts
    - _Requirements: 5.2, 5.5_

- [ ] 22. Frontend - Chat Panel Component
  - [ ] 22.1 Create ChatPanel component
    - Display chat messages with sender name and timestamp
    - Implement message input field
    - Implement send button
    - Support emoji picker
    - Auto-scroll to latest message
    - Implement collapsible panel
    - Show unread message count when collapsed
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 7.4_

  - [ ]* 22.2 Write unit tests for ChatPanel
    - Test message rendering
    - Test message sending
    - Test emoji support
    - _Requirements: 6.1, 6.2, 6.4_

- [ ] 23. Frontend - Participant List Component
  - [ ] 23.1 Create ParticipantList component
    - Display list of all participants
    - Show participant name, role badge, and online status
    - Show video/audio status icons
    - Implement promote to moderator button (owner only)
    - Implement kick button (owner/moderator only)
    - _Requirements: 3.1, 3.2, 3.3_

  - [ ]* 23.2 Write unit tests for ParticipantList
    - Test participant rendering
    - Test role-based button visibility
    - _Requirements: 3.1, 3.2_

- [ ] 24. Frontend - Main Watch Together Page
  - [ ] 24.1 Create watch-together room page
    - Create /watch-together/[roomId]/page.tsx
    - Integrate useWatchTogether hook
    - Pass videoRef from useWatchTogether to CinemaPlayer
    - Compose CinemaPlayer, VideoGrid, ChatPanel, and ParticipantList
    - Implement responsive layout (desktop: multi-column, mobile: stacked)
    - Handle room join on page load
    - Handle room leave on page unload
    - Display loading state while joining
    - Display error state if join fails
    - Display sync debug info (drift, clockOffset) in dev mode
    - _Requirements: 2.5, 7.1, 7.2, 7.3, 7.4, 10.1, 10.2, 10.3_

  - [ ]* 24.2 Write integration tests for watch together page
    - Test complete user flow
    - Test responsive layout
    - Test timeline sync integration
    - _Requirements: 2.5, 10.1, 10.2, 10.3_

- [ ] 25. Frontend - Notification System
  - [ ] 25.1 Implement notification components
    - Create toast notification component
    - Display notifications for participant joined/left
    - Display notifications for room closed
    - Display notifications for ownership transfer
    - Display notifications for errors
    - Display notification when sync drift is high (>1s)
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [ ]* 25.2 Write unit tests for notifications
    - Test notification display
    - Test notification dismissal
    - _Requirements: 11.1, 11.3_

- [ ] 26. Frontend - Error Handling and Graceful Degradation
  - Implement error boundaries for components
  - Add retry logic for failed API calls
  - Display user-friendly error messages
  - Implement fallback UI when video fails (audio only mode)
  - Implement fallback UI when Agora fails (chat and sync only)
  - Add manual resync button for sync failures
  - Display "Syncing..." indicator when drift correction is active
  - _Requirements: 4.6, 5.7, 9.4_

- [ ] 27. Checkpoint - End-to-End Testing
  - Test complete flow: browse rooms → create room → join room → watch together → chat → video call → leave
  - Test on multiple devices simultaneously
  - Test on different browsers (Chrome, Firefox, Safari, Edge)
  - Test on mobile devices (iOS and Android)
  - Verify playback synchronization accuracy (drift should be <100ms most of the time)
  - Verify video/audio quality
  - Verify clock sync is working (check clockOffset values)
  - Verify heartbeat sync is broadcasting every 3 seconds
  - Ask the user if questions arise

- [ ] 28. Documentation and Deployment Preparation
  - Update README with Watch Together feature documentation
  - Document environment variables for Agora configuration
  - Create user guide for Watch Together feature
  - Add API documentation for REST endpoints
  - Add WebSocket event documentation (including timeline-sync and ping/pong)
  - Document the authoritative timeline synchronization approach
  - Prepare deployment configuration for WebSocket support
  - _Requirements: All_

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
- The implementation follows the existing hexagonal architecture pattern
- WebSocket and Agora SDK integration are critical for real-time features
- Frontend components are designed to be responsive and accessible
- **NEW**: Timeline synchronization uses authoritative timeline approach, not event-based sync
- **NEW**: Clock synchronization is critical for accurate drift calculation
- **NEW**: Drift correction uses gradual playback rate adjustment for smooth experience
