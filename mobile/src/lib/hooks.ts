import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from './api';
import type { Meta } from './types';

interface Loaded<T> { key: string | null; data: T | null; error: string | null }

// Loads data for `path` + `query`, reloads when they change, and again whenever
// the screen regains focus (e.g. after editing on another screen).
export function useFetch<T>(path: string | null, query?: Record<string, any>) {
  const key = path ? path + JSON.stringify(query ?? {}) : null;
  const [loaded, setLoaded] = useState<Loaded<T>>({ key: null, data: null, error: null });
  const [refreshing, setRefreshing] = useState(false);
  const pathRef = useRef(path);
  const queryRef = useRef(query);
  const keyRef = useRef(key);
  useEffect(() => { pathRef.current = path; queryRef.current = query; keyRef.current = key; });

  // State is only set after the request settles, and only if the key is still current.
  const fetchFor = useCallback(async (k: string | null, p: string | null, q?: Record<string, any>) => {
    if (!p) return;
    try {
      const data = await api.get<T>(p, q);
      if (keyRef.current === k) setLoaded({ key: k, data, error: null });
    } catch (e: any) {
      if (keyRef.current === k) setLoaded((prev) => ({ key: k, data: prev.key === k ? prev.data : null, error: e.message }));
    }
  }, []);

  useEffect(() => {
    fetchFor(key, path, query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fetchFor]);

  const reload = useCallback(async () => {
    setRefreshing(true);
    await fetchFor(keyRef.current, pathRef.current, queryRef.current);
    setRefreshing(false);
  }, [fetchFor]);

  const first = useRef(true);
  useFocusEffect(useCallback(() => {
    if (first.current) { first.current = false; return; }
    reload();
  }, [reload]));

  const setData = useCallback((fn: T | ((d: T | null) => T | null)) => {
    setLoaded((prev) => ({ ...prev, data: typeof fn === 'function' ? (fn as (d: T | null) => T | null)(prev.data) : fn }));
  }, []);

  const loading = path ? loaded.key !== key || refreshing : false;
  return { data: loaded.data, error: loaded.key === key ? loaded.error : null, loading, reload, setData };
}

let metaCache: Meta | null = null;
export function useMeta() {
  const [meta, setMeta] = useState<Meta | null>(metaCache);
  useEffect(() => {
    api.get<Meta>('/meta').then((m) => { metaCache = m; setMeta(m); }).catch(() => {});
  }, []);
  return meta;
}
