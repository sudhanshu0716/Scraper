import React, { createContext, useState, useContext, useCallback } from 'react';
import axios from 'axios';

const JobContext = createContext();

export const useJobs = () => useContext(JobContext);

export const JobProvider = ({ children }) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch jobs with search, category, and source query parameters
  const fetchJobs = useCallback(async (filters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const { search, category, source } = filters;
      const params = {};
      if (search) params.search = search;
      if (category && category !== 'All') params.category = category;
      if (source && source !== 'All') params.source = source;

      const { data } = await axios.get('/api/jobs', { params });
      setJobs(data);
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError(err.message || 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  // Trigger scraper engines manually
  const triggerScrape = async (type) => {
    // type: 'internshala', 'remotive', or 'mock'
    const { data } = await axios.post(`/api/admin/scrape/${type}`);
    return data;
  };

  // Delete a job manually
  const deleteJob = async (jobId) => {
    await axios.delete(`/api/jobs/${jobId}`);
    setJobs((prev) => prev.filter((j) => j._id !== jobId));
  };

  return (
    <JobContext.Provider
      value={{
        jobs,
        loading,
        error,
        fetchJobs,
        triggerScrape,
        deleteJob,
      }}
    >
      {children}
    </JobContext.Provider>
  );
};
