import { useEffect, useState } from "react";
import { Lightbulb, RefreshCw } from "lucide-react";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

const AIInsightsCard = () => {
  const [insights, setInsights] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchInsights = async () => {
      setIsLoading(true);
      setFailed(false);
      try {
        const response = await axiosInstance.get(API_PATHS.AI.GET_DASHBOARD_SUMMARY);
        if (!cancelled) setInsights(response.data?.insights || []);
      } catch (error) {
        console.error("Failed to fetch AI insights:", error);
        if (!cancelled) {
          setInsights([]);
          setFailed(true);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchInsights();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <div className="bg-gradient-to-br from-brand-50 to-white p-5 sm:p-6 rounded-xl border border-brand-100 shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center">
          <span className="w-9 h-9 rounded-lg bg-accent-100 flex items-center justify-center mr-3">
            <Lightbulb className="w-5 h-5 text-accent-600" />
          </span>
          <h3 className="text-lg font-semibold text-slate-900">AI Insights</h3>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          disabled={isLoading}
          className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-brand-700 disabled:opacity-50"
          aria-label="Refresh insights"
          title="Refresh insights"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-4 bg-brand-100 rounded w-3/4" />
          <div className="h-4 bg-brand-100 rounded w-5/6" />
          <div className="h-4 bg-brand-100 rounded w-1/2" />
        </div>
      ) : failed ? (
        <p className="text-sm text-slate-500">
          AI insights are unavailable right now. Check the backend's Gemini API key and try again.
        </p>
      ) : insights.length === 0 ? (
        <p className="text-sm text-slate-500">No insights yet. Create a few invoices to get started.</p>
      ) : (
        <ul className="space-y-3">
          {insights.map((insight, index) => (
            <li key={index} className="flex gap-3 text-slate-700 leading-relaxed">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0" />
              <span>{insight}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AIInsightsCard;
