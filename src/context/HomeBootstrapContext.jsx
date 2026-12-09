'use client';

import React, { createContext, useContext } from 'react';

const HomeBootstrapContext = createContext({
  initialBlogPosts: null,
  initialLayoutDoc: null,
});

export function HomeBootstrapProvider({ initialBlogPosts = null, initialLayoutDoc = null, children }) {
  return (
    <HomeBootstrapContext.Provider value={{ initialBlogPosts, initialLayoutDoc }}>
      {children}
    </HomeBootstrapContext.Provider>
  );
}

export function useHomeBootstrap() {
  return useContext(HomeBootstrapContext);
}
