import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  query,
  where,
  getDocs,
  Timestamp,
  addDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { WorkoutSession, UserProfile, WorkoutHistory } from '@/lib/types';

const WORKOUTS_COLLECTION = 'workouts';
const USERS_COLLECTION = 'users';
const HISTORY_COLLECTION = 'workout_history';

/**
 * Save a workout session to Firebase
 */
export async function saveWorkoutSession(session: WorkoutSession): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, WORKOUTS_COLLECTION), {
      ...session,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error('[WorkoutAI] Error saving workout:', error);
    throw error;
  }
}

/**
 * Get all workouts for a user
 */
export async function getUserWorkouts(userId: string): Promise<WorkoutSession[]> {
  try {
    const q = query(collection(db, WORKOUTS_COLLECTION), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    })) as WorkoutSession[];
  } catch (error) {
    console.error('[WorkoutAI] Error getting workouts:', error);
    return [];
  }
}

/**
 * Get a single workout by ID
 */
export async function getWorkout(workoutId: string): Promise<WorkoutSession | null> {
  try {
    const docRef = doc(db, WORKOUTS_COLLECTION, workoutId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        ...docSnap.data(),
        id: docSnap.id,
      } as WorkoutSession;
    }
    return null;
  } catch (error) {
    console.error('[WorkoutAI] Error getting workout:', error);
    return null;
  }
}

/**
 * Update user profile
 */
export async function updateUserProfile(userId: string, profile: Partial<UserProfile>): Promise<void> {
  try {
    const userRef = doc(db, USERS_COLLECTION, userId);
    await updateDoc(userRef, {
      ...profile,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('[WorkoutAI] Error updating user profile:', error);
    throw error;
  }
}

/**
 * Get user profile
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const docRef = doc(db, USERS_COLLECTION, userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.error('[WorkoutAI] Error getting user profile:', error);
    return null;
  }
}

/**
 * Create initial user profile
 */
export async function createUserProfile(userId: string, email: string, displayName: string): Promise<void> {
  try {
    const userRef = doc(db, USERS_COLLECTION, userId);
    await setDoc(userRef, {
      uid: userId,
      email,
      displayName,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('[WorkoutAI] Error creating user profile:', error);
    throw error;
  }
}

/**
 * Get workout history summary
 */
export async function getWorkoutHistory(userId: string): Promise<WorkoutHistory> {
  try {
    const workouts = await getUserWorkouts(userId);

    const totalReps = workouts.reduce((sum, session) => {
      return sum + session.sets.reduce((setSum, set) => setSum + set.completedReps, 0);
    }, 0);

    const avgFormScore =
      workouts.length > 0
        ? workouts.reduce((sum, session) => sum + session.averageFormScore, 0) / workouts.length
        : 0;

    return {
      sessions: workouts,
      totalWorkouts: workouts.length,
      totalReps,
      averageFormScore: avgFormScore,
      lastWorkoutDate: workouts.length > 0 ? workouts[workouts.length - 1].startTime : 0,
    };
  } catch (error) {
    console.error('[WorkoutAI] Error getting workout history:', error);
    return {
      sessions: [],
      totalWorkouts: 0,
      totalReps: 0,
      averageFormScore: 0,
      lastWorkoutDate: 0,
    };
  }
}

/**
 * Get workout statistics for a specific exercise
 */
export async function getExerciseStats(userId: string, exerciseType: string) {
  try {
    const workouts = await getUserWorkouts(userId);

    const exerciseSessions = workouts
      .map((session) => {
        const sets = session.sets.filter((set) => set.exerciseType === exerciseType);
        return {
          date: new Date(session.startTime),
          sets,
          totalReps: sets.reduce((sum, set) => sum + set.completedReps, 0),
          avgFormScore: sets.length > 0 ? sets.reduce((sum, set) => sum + set.averageFormScore, 0) / sets.length : 0,
        };
      })
      .filter((session) => session.sets.length > 0);

    return {
      totalSessions: exerciseSessions.length,
      totalReps: exerciseSessions.reduce((sum, session) => sum + session.totalReps, 0),
      avgFormScore:
        exerciseSessions.length > 0
          ? exerciseSessions.reduce((sum, session) => sum + session.avgFormScore, 0) / exerciseSessions.length
          : 0,
      trend: exerciseSessions,
    };
  } catch (error) {
    console.error('[WorkoutAI] Error getting exercise stats:', error);
    return null;
  }
}

/**
 * Delete a workout
 */
export async function deleteWorkout(workoutId: string): Promise<void> {
  try {
    const docRef = doc(db, WORKOUTS_COLLECTION, workoutId);
    await updateDoc(docRef, { deleted: true, deletedAt: Timestamp.now() });
  } catch (error) {
    console.error('[WorkoutAI] Error deleting workout:', error);
    throw error;
  }
}
