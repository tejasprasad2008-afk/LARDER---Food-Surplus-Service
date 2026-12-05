import { useEffect, useState } from 'react';
import { apiRequest } from '../../services/apiClient.js';
import { Card } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

/**
 * Lazy-loaded business analytics panel with date range, waste-avoided chart, and best-sellers.
 * @param {object} props
 * @param {string} props.token
 */
export default function AnalyticsPanel({ token }) {
  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
  const [from, setFrom] = useState(thirtyDaysAgo);
  const [to, setTo] = useState(today);
  const [groupBy, setGroupBy] = useState('day');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      from: `${from}T00:00:00.000Z`,
      to: `${to}T23:59:59.999Z`,
      groupBy,
    });
    apiRequest(`/business/analytics?${params.toString()}`, { token })
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load analytics');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, from, to, groupBy]);

  const maxItems = Math.max(1, ...(data?.trend || []).map((t) => t.items_rescued));

  return (
    <div className="biz-list">
      <Card>
        <h2>Sales & Waste Analytics</h2>
        <div className="biz-grid-3">
          <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <Select label="Group by" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
            <option value="day">Daily</option>
            <option value="week">Weekly</option>
          </Select>
        </div>
      </Card>

      <Toast tone="error">{error}</Toast>
      {loading ? <Skeleton height="200px" /> : null}

      {!loading && data ? (
        <>
          <div className="biz-grid-3">
            <Card>
              <div>Items rescued</div>
              <strong style={{ fontSize: 'var(--text-2xl)' }}>{data.itemsRescued}</strong>
            </Card>
            <Card>
              <div>Revenue earned</div>
              <strong style={{ fontSize: 'var(--text-2xl)' }}>₹{data.revenueInr}</strong>
            </Card>
            <Card>
              <div>Original value recovered</div>
              <strong style={{ fontSize: 'var(--text-2xl)' }}>
                ₹{data.originalValueRecoveredInr}
              </strong>
            </Card>
            <Card>
              <div>Sell-through rate</div>
              <strong style={{ fontSize: 'var(--text-2xl)' }}>{data.sellThroughRate}%</strong>
            </Card>
            <Card>
              <div>No-show rate</div>
              <strong style={{ fontSize: 'var(--text-2xl)' }}>{data.noShowRate}%</strong>
            </Card>
          </div>

          <Card>
            <h3>Waste-Avoided Trend (Items Rescued)</h3>
            {data.trend.length === 0 ? (
              <p>No collected orders in this date range yet.</p>
            ) : (
              <>
                <svg
                  viewBox={`0 0 ${Math.max(300, data.trend.length * 60)} 140`}
                  width="100%"
                  height="140"
                  role="img"
                  aria-label="Bar chart of items rescued over time"
                >
                  {data.trend.map((pt, idx) => {
                    const barHeight = Math.round((pt.items_rescued / maxItems) * 90);
                    const x = idx * 60 + 15;
                    const y = 105 - barHeight;
                    return (
                      <g key={pt.period}>
                        <rect
                          x={x}
                          y={y}
                          width="32"
                          height={barHeight}
                          rx="4"
                          fill="var(--color-primary)"
                        />
                        <text
                          x={x + 16}
                          y="125"
                          fontSize="10"
                          textAnchor="middle"
                          fill="currentColor"
                        >
                          {pt.period.slice(5)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <table>
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th>Items Rescued</th>
                      <th>Revenue (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.trend.map((pt) => (
                      <tr key={pt.period}>
                        <td>{pt.period}</td>
                        <td>{pt.items_rescued}</td>
                        <td>₹{pt.revenue_inr}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </Card>

          <Card>
            <h3>Best Sellers</h3>
            {data.bestSellers.length === 0 ? (
              <p>No best-sellers yet.</p>
            ) : (
              <ul>
                {data.bestSellers.map((item) => (
                  <li key={item.id}>
                    <strong>{item.title}</strong> — {item.units_rescued} rescued (₹
                    {item.revenue_inr})
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
