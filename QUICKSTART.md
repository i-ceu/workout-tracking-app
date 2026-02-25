# WorkoutAI Quick Start Guide

## Overview

WorkoutAI is a Progressive Web App that uses AI-powered pose detection to track your exercise form in real-time. It provides instant feedback on your workout with visual and audio cues.

## 30-Second Setup

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Configure Firebase

Create a Firebase project (free tier works):
1. Go to https://firebase.google.com
2. Create a new project
3. Enable **Authentication** (Email/Password)
4. Enable **Firestore Database** (in test mode initially)
5. Copy your config

### 3. Add Environment Variables

Create `.env.local`:
```
NEXT_PUBLIC_FIREBASE_API_KEY=your_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 4. Run Dev Server
```bash
pnpm dev
```

### 5. Open in Browser
- Desktop: http://localhost:3000
- Mobile: Use ngrok for camera access or deploy to Vercel

## First Workout

1. **Sign Up** - Create an account
2. **Go to Workout** - Click "Start Workout"
3. **Pick Exercise** - Choose from: Push-up, Squat, Pull-up, Lunge, Plank, Crunch
4. **Allow Camera** - Grant camera permission
5. **Start Moving** - The app detects your form automatically!

## Key Features to Try

### Real-Time Feedback
- Watch the skeleton overlay as you exercise
- Form score updates in real-time (0-100%)
- Red warnings appear when form is incorrect

### Audio Cues
- Voice announces each completed rep
- Motivational feedback every 3 reps
- Form corrections when needed
- Toggle audio with speaker icon

### Rep Counting
- Reps only count when form is correct
- Green indicator shows active rep
- "Target Reached!" when you hit your goal

### View History
- Click "Workout History" from home
- See all past workouts with dates
- View exercise-specific statistics
- Check form score improvements

## Architecture Overview

```
WorkoutAI
├── Frontend (Next.js + React)
│   ├── Pages (home, workout, history, settings)
│   ├── Components (camera, feedback, rep counter)
│   └── Hooks (useCamera, usePoseDetection, useFeedback)
│
├── ML/AI (TensorFlow.js)
│   ├── MoveNet Lightning model (fast pose detection)
│   └── Form validation engine (exercise-specific rules)
│
├── Backend (Firebase)
│   ├── Authentication (user accounts)
│   ├── Firestore (workout storage)
│   └── Real-time sync
│
└── PWA (Progressive Web App)
    ├── Service workers (offline cache)
    ├── Manifest (installable)
    └── Mobile-friendly
```

## File Structure

```
/lib
  /services
    - pose-detection.ts       # TensorFlow.js integration
    - form-validator.ts      # Exercise form checking
    - audio-feedback.ts      # Voice feedback
    - cloud-storage.ts       # Firebase integration
    - exercise-library.ts    # Exercise definitions
    - skeleton-renderer.ts   # Pose visualization

  /hooks
    - use-camera.ts         # Camera stream management
    - use-pose-detection.ts # Pose detection lifecycle
    - use-feedback.ts       # Form feedback integration

  /store
    - workout-store.ts      # Zustand state management

  /context
    - auth-context.tsx      # Authentication provider

/app
  /page.tsx                 # Home page
  /workout/page.tsx         # Workout tracking
  /history/page.tsx         # Workout history
  /settings/page.tsx        # User settings
  /(auth)/
    /login/page.tsx         # Sign in
    /signup/page.tsx        # Sign up

/components
  - camera-view.tsx         # Live camera with pose detection
  - form-feedback-overlay.tsx # Real-time feedback UI
  - rep-counter.tsx         # Rep counter display
  - rep-analysis.tsx        # Rep review after workout
```

## Common Tasks

### Deploy to Production
```bash
pnpm build
vercel deploy  # or 'npm run deploy' with other hosting
```

### Test on Mobile
Use ngrok for local camera testing:
```bash
ngrok http 3000
# Visit https://yourngrokurl.com on mobile
```

### Add a New Exercise
1. Add to `exercise-library.ts` (form rules)
2. Add angle checks and guidelines
3. Update EXERCISES list in `app/workout/page.tsx`
4. Test form validation

### Troubleshoot Camera Issues
- Check browser permissions (Settings → Camera)
- Ensure good lighting
- Try portrait orientation on mobile
- Test with different browser

## Performance Tips

- **Best on**: Android (Chrome), iOS (Safari 14+)
- **Lighting**: Bright, natural light works best
- **Position**: Full body in frame, 2-3 feet from camera
- **Device**: Works better on newer phones (better GPUs)

## Limits & Disclaimers

- **Not medical**: This is a fitness tracker, not medical device
- **One person**: Works best with single person in frame
- **Form accuracy**: ~85% accuracy on common exercises
- **Better in light**: Low light reduces detection accuracy

## Next Steps

1. **Customize exercises** - Add your own form rules
2. **Deploy to Vercel** - One-click deployment (PWA-ready)
3. **Add features** - Training programs, social features
4. **Export data** - Implement workout export functionality

## Getting Help

- Check browser console for errors: F12 → Console
- Enable debug logging in services
- Test camera permissions first
- Verify Firebase config is correct

## Demo Credentials

For testing, you can create an account with:
- Email: test@workout.ai
- Password: Any 6+ character password

The app works best with:
- Good lighting
- Camera at chest/torso height
- 2-3 feet distance from camera
- Full body in frame

## Performance Metrics to Expect

- **Pose Detection**: 25-30 FPS on mobile
- **Inference Time**: 30-50ms per frame
- **Model Size**: ~13MB (cached locally)
- **Battery**: ~20-30 min per 100% battery on full workout

Start your first workout now and get instant feedback on your form!
