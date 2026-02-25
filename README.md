# WorkoutAI - AI-Powered Fitness Form Detection

A Progressive Web App (PWA) that uses real-time AI and pose detection to track exercise form, count reps, and provide instant feedback during workouts.

## Features

### Real-Time Form Detection
- **Live Pose Detection**: Uses TensorFlow.js and MoveNet Lightning model for 30+ FPS performance
- **Skeleton Visualization**: Visual overlay showing detected keypoints and joints
- **Form Scoring**: Real-time form score (0-100%) based on exercise biomechanics

### Exercise Library
Supports 6 core exercises with form validation:
- Push-ups (upper body)
- Squats (lower body)
- Pull-ups (upper body)
- Lunges (lower body)
- Planks (core)
- Crunches (core)

### Real-Time Feedback
- **Visual Feedback**: On-screen form corrections and angle measurements
- **Audio Feedback**: Text-to-speech form corrections and motivational cues
- **Rep Detection**: Automatic rep counting with form validation
- **Form Issues**: Detailed feedback on specific joint angles and form problems

### Workout Tracking
- **Session Management**: Create and track complete workout sessions
- **Rep Analysis**: Detailed breakdown of each rep's performance
- **Cloud Storage**: Automatic sync to Firebase
- **Progress Tracking**: Historical data and statistics

### User Features
- **User Authentication**: Firebase auth with email/password signup
- **Workout History**: Browse and review past workouts
- **Exercise Statistics**: Track form improvement over time
- **Settings**: Customize audio, feedback strictness, and display options

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **ML/AI**: TensorFlow.js, MoveNet Lightning pose detection
- **Backend**: Firebase (Auth, Firestore)
- **Styling**: Tailwind CSS, shadcn/ui components
- **State Management**: Zustand
- **PWA**: next-pwa, Web Speech API

## Getting Started

### Prerequisites
- Node.js 18+
- Firebase project credentials
- Modern browser with camera access

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/workout-ai.git
   cd workout-ai
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up Firebase**
   - Create a Firebase project at https://firebase.google.com
   - Enable Authentication (Email/Password)
   - Enable Firestore Database
   - Add your Firebase credentials to environment variables

4. **Create `.env.local`**
   ```
   NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   ```

5. **Run the development server**
   ```bash
   pnpm dev
   ```

6. **Open in browser**
   - Navigate to http://localhost:3000
   - On mobile: Use ngrok or deployed URL for camera access

### Building for Production

```bash
pnpm build
pnpm start
```

## Usage

### Starting a Workout

1. **Sign In** - Create account or log in
2. **Home Page** - Click "Start Workout"
3. **Select Exercise** - Choose from 6 available exercises
4. **Set Target Reps** - Adjust target rep count
5. **Start Camera** - Allow camera permissions
6. **Perform Exercise** - Form detection begins automatically

### During Workout

- **Live Feedback** - See form score and issues in real-time
- **Rep Counting** - Reps are automatically counted when form is correct
- **Audio Cues** - Voice feedback on form corrections
- **Stats Display** - Top right shows FPS, inference time, keypoints

### Viewing History

- **Workout History** - Browse all past workouts
- **Exercise Stats** - See form trends for specific exercises
- **Rep Analysis** - Review detailed breakdown of each rep

## Architecture

### Key Services

**Pose Detection** (`lib/services/pose-detection.ts`)
- TensorFlow.js integration
- MoveNet Lightning model loading
- Frame processing and keypoint extraction
- Angle calculations and pose normalization

**Form Validation** (`lib/services/form-validator.ts`)
- Exercise-specific form rules
- Real-time angle checking
- Rep phase detection (idle → starting → in_progress → completing)
- Issue aggregation and scoring

**Audio Feedback** (`lib/services/audio-feedback.ts`)
- Web Speech API integration
- Form correction announcements
- Motivational feedback
- Rep counting audio

**Cloud Storage** (`lib/services/cloud-storage.ts`)
- Firebase Firestore integration
- Workout session persistence
- User profile management
- Workout history and statistics

### Key Hooks

**usePoseDetection** - Manages pose detection lifecycle and frame processing
**useCamera** - Handles camera stream and frame capture
**useFeedback** - Integrates form validation and audio feedback
**useWorkoutStore** - Zustand store for workout state management

## Performance Optimizations

- **Frame Skipping**: Processes frames at 30 FPS for smooth performance on mobile
- **Model Optimization**: Uses lightweight MoveNet Lightning model
- **GPU Acceleration**: Leverages GPU when available
- **Lazy Loading**: Firebase and TensorFlow loaded on-demand
- **PWA Caching**: Service workers cache critical assets

## Browser Support

- **Mobile**: iOS Safari 14+, Android Chrome 90+
- **Desktop**: Chrome, Firefox, Safari (camera access required)
- **Requirements**: Camera access, WebGL support for TensorFlow.js

## Limitations

- Works best with 1-2 people in frame
- Requires good lighting for optimal pose detection
- Mobile performance varies by device capabilities
- Not for medical diagnosis or professional athletic analysis

## Future Enhancements

- [ ] Multiple camera angles for better form detection
- [ ] Custom exercise creation
- [ ] Social features (compare with friends)
- [ ] Training programs and workout plans
- [ ] Advanced metrics (power, speed, ROM)
- [ ] Export workout data
- [ ] Video recording and playback
- [ ] Wearable device integration
- [ ] Push notifications for reminders
- [ ] Offline mode with sync

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see LICENSE file for details.

## Disclaimer

WorkoutAI provides fitness tracking and form feedback based on AI analysis. Always consult with a healthcare provider or certified personal trainer before starting any new exercise program. WorkoutAI is not a substitute for professional medical or fitness advice.

## Support

For issues, questions, or feedback:
- Open an issue on GitHub
- Email: support@workoutai.com

## Acknowledgments

- [TensorFlow.js](https://www.tensorflow.org/js) for ML capabilities
- [MoveNet](https://blog.tensorflow.org/2021/08/movenet-deep-learning-model-for-pose.html) for pose detection
- [Firebase](https://firebase.google.com) for backend services
- [shadcn/ui](https://ui.shadcn.com) for UI components
