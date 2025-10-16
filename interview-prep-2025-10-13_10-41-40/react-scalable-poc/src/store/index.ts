import { configureStore, combineReducers } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import storage from 'redux-persist/lib/storage';

import authSlice from './slices/authSlice';
import userSlice from './slices/userSlice';
import productsSlice from './slices/productsSlice';
import cartSlice from './slices/cartSlice';
import notificationSlice from './slices/notificationSlice';
import uiSlice from './slices/uiSlice';

// Persist configuration
const persistConfig = {
  key: 'root',
  version: 1,
  storage,
  whitelist: ['auth', 'cart'], // Only persist auth and cart
  blacklist: ['ui', 'notification'], // Don't persist UI state
};

// Combine all reducers
const rootReducer = combineReducers({
  auth: authSlice,
  user: userSlice,
  products: productsSlice,
  cart: cartSlice,
  notification: notificationSlice,
  ui: uiSlice,
});

// Create persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store with middleware
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat([
      // Add custom middleware here
      // apiMiddleware,
      // loggerMiddleware,
    ]),
  devTools: process.env.NODE_ENV !== 'production',
});

export const persistor = persistStore(store);

// Types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Selector hooks
export const selectAuth = (state: RootState) => state.auth;
export const selectUser = (state: RootState) => state.user;
export const selectProducts = (state: RootState) => state.products;
export const selectCart = (state: RootState) => state.cart;
export const selectNotification = (state: RootState) => state.notification;
export const selectUI = (state: RootState) => state.ui;