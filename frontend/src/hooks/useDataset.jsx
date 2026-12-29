import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { datasetApi, extractErrorMessage } from '../services/api';

const DatasetContext = createContext(null);

export function DatasetProvider({ children }) {
  const [dataset, setDataset] = useState(null);
  const [samples, setSamples] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [backendStatus, setBackendStatus] = useState('checking');

  const refreshHistory = useCallback(async () => {
    try {
      const res = await datasetApi.list();
      setHistory(res.history || []);
    } catch {
      // ignore transient history errors
    }
  }, []);

  const refresh = useCallback(async (datasetId) => {
    setLoading(true);
    setError('');
    try {
      await datasetApi.health();
      setBackendStatus('online');
      const [preview, sampleRes] = await Promise.all([
        datasetApi.preview(datasetId, 12),
        datasetApi.samples(),
      ]);
      setDataset(preview);
      setSamples(sampleRes.samples || []);
      await refreshHistory();
    } catch (err) {
      setBackendStatus('offline');
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [refreshHistory]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const loadSample = useCallback(async (name) => {
    setLoading(true);
    setError('');
    try {
      const data = await datasetApi.loadSample(name);
      setDataset(data);
      await refreshHistory();
      return data;
    } catch (err) {
      const msg = extractErrorMessage(err);
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, [refreshHistory]);

  const uploadCsv = useCallback(async (file) => {
    setLoading(true);
    setError('');
    try {
      const data = await datasetApi.upload(file);
      setDataset(data);
      await refreshHistory();
      return data;
    } catch (err) {
      const msg = extractErrorMessage(err);
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, [refreshHistory]);

  const updateSelection = useCallback(async (payload) => {
    setError('');
    try {
      const data = await datasetApi.updateSelection({
        dataset_id: dataset?.dataset_id,
        ...payload,
      });
      setDataset(data);
      return data;
    } catch (err) {
      const msg = extractErrorMessage(err);
      setError(msg);
      throw new Error(msg);
    }
  }, [dataset?.dataset_id]);

  const clean = useCallback(async (payload) => {
    setError('');
    try {
      const data = await datasetApi.clean({
        dataset_id: dataset?.dataset_id,
        ...payload,
      });
      setDataset(data);
      await refreshHistory();
      return data;
    } catch (err) {
      const msg = extractErrorMessage(err);
      setError(msg);
      throw new Error(msg);
    }
  }, [dataset?.dataset_id, refreshHistory]);

  return (
    <DatasetContext.Provider
      value={{
        dataset,
        samples,
        history,
        loading,
        error,
        backendStatus,
        refresh,
        refreshHistory,
        loadSample,
        uploadCsv,
        updateSelection,
        clean,
      }}
    >
      {children}
    </DatasetContext.Provider>
  );
}

export function useDataset() {
  return useContext(DatasetContext);
}
