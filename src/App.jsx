import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { AllCommunityModule, ModuleRegistry, themeQuartz, colorSchemeDark } from 'ag-grid-community';
import { Copy, Pin, PinOff, Search } from 'lucide-react';
import './App.css';

// Register all community modules
ModuleRegistry.registerModules([AllCommunityModule]);

// Define the dark theme
const myTheme = themeQuartz.withPart(colorSchemeDark).withParams({
  accentColor: "#38bdf8",
  backgroundColor: "#1e293b",
  headerBackgroundColor: "#0f172a",
  headerForegroundColor: "#38bdf8",
  rowHoverColor: "rgba(56, 189, 248, 0.1)",
  selectedRowBackgroundColor: "rgba(56, 189, 248, 0.2)",
  oddRowBackgroundColor: "#243146",
  fontFamily: "'Inter', sans-serif",
  fontSize: "14px",
});

const ActionRenderer = (params) => {
  const { data, context, node } = params;
  if (!data) return null;

  const isPinned = node.rowPinned === 'top';

  const onCopy = () => {
    const json = JSON.stringify(data, null, 2);
    navigator.clipboard.writeText(json);
    alert('Row data copied to clipboard as JSON!');
  };

  const onPinToggle = () => {
    if (isPinned) {
      context.unpinRow(data);
    } else {
      context.pinRow(data);
    }
  };

  return (
    <div className="action-buttons">
      <button onClick={onCopy} title="Copy as JSON" className="btn-icon">
        <Copy size={16} />
      </button>
      <button onClick={onPinToggle} title={isPinned ? "Unpin" : "Pin to top"} className="btn-icon">
        {isPinned ? <PinOff size={16} color="#ef4444" /> : <Pin size={16} />}
      </button>
    </div>
  );
};

function App() {
  const gridRef = useRef();
  const [quickFilterText, setQuickFilterText] = useState('');

  // Generating dataset
  const initialData = [
    { firstName: 'John', lastName: 'Doe', email: 'john.doe@techcorp.com', department: 'Engineering', position: 'Senior Full Stack Developer', salary: 115000 },
    { firstName: 'Jane', lastName: 'Smith', email: 'jane.smith@creative.io', department: 'Marketing', position: 'Product Marketing Manager', salary: 92000 },
    { firstName: 'Alice', lastName: 'Johnson', email: 'alice.j@enterprise.com', department: 'Sales', position: 'Director of Business Development', salary: 145000 },
    { firstName: 'Bob', lastName: 'Brown', email: 'bob.b@techcorp.com', department: 'Engineering', position: 'Junior Frontend Developer', salary: 68000 },
    { firstName: 'Charlie', lastName: 'Davis', email: 'charlie.d@hr-solutions.net', department: 'HR', position: 'Senior Talent Acquisition', salary: 75000 },
    { firstName: 'Diana', lastName: 'Prince', email: 'diana.p@designhub.com', department: 'Design', position: 'Lead UI/UX Designer', salary: 105000 },
    { firstName: 'Edward', lastName: 'Norton', email: 'edward.n@operations.biz', department: 'Operations', position: 'Logistics Coordinator', salary: 62000 },
    { firstName: 'Fiona', lastName: 'Gallagher', email: 'fiona.g@salesforce.com', department: 'Sales', position: 'Account Executive', salary: 88000 },
    { firstName: 'George', lastName: 'Miller', email: 'george.m@infra.tech', department: 'Engineering', position: 'DevOps Engineer', salary: 125000 },
    { firstName: 'Hannah', lastName: 'Abbott', email: 'hannah.a@legal.gov', department: 'Compliance', position: 'Regulatory Compliance Analyst', salary: 82000 },
  ];

  const fullData = useMemo(() => {
    const data = [];
    for (let i = 0; i < 1000; i++) {
      const base = initialData[i % initialData.length];
      data.push({ ...base, id: i, firstName: `${base.firstName.split(' ')[0]} ${i + 1}` });
    }
    return data;
  }, []);

  const [pinnedRows, setPinnedRows] = useState([]);

  const pinRow = useCallback((data) => {
    setPinnedRows(prev => {
      if (prev.find(row => row.id === data.id)) return prev;
      return [...prev, data];
    });
  }, []);

  const unpinRow = useCallback((data) => {
    setPinnedRows(prev => prev.filter(row => row.id !== data.id));
  }, []);

  const [colDefs] = useState([
    {
      headerName: '',
      cellRenderer: ActionRenderer,
      width: 80,
      pinned: 'left',
      sortable: false,
      filter: false,
      resizable: false,
      suppressMovable: true
    },
    { field: 'firstName', headerName: 'First Name', flex: 1, minWidth: 120 },
    { field: 'lastName', headerName: 'Last Name', flex: 1, minWidth: 120 },
    { field: 'email', headerName: 'Email Address', flex: 1.5, minWidth: 200 },
    { field: 'department', headerName: 'Department', flex: 1, minWidth: 130 },
    { field: 'position', headerName: 'Position', flex: 1.2, minWidth: 180 },
    {
      field: 'salary',
      headerName: 'Annual Salary',
      flex: 1,
      minWidth: 120,
      filter: 'agNumberColumnFilter',
      valueFormatter: params => params.value ? '$' + params.value.toLocaleString() : ''
    },
  ]);

  const defaultColDef = useMemo(() => ({
    sortable: true,
    filter: true,
    floatingFilter: true,
    resizable: true,
  }), []);

  // Server-side simulation logic
  const getProcessedData = (filterModel, sortModel, quickFilter) => {
    let result = [...fullData];

    if (quickFilter) {
      const search = quickFilter.toLowerCase();
      result = result.filter(item =>
        Object.values(item).some(val =>
          val && val.toString().toLowerCase().includes(search)
        )
      );
    }

    Object.keys(filterModel).forEach(key => {
      const filter = filterModel[key];
      const field = key;

      if (filter.filterType === 'text') {
        const query = filter.filter.toLowerCase();
        result = result.filter(item => {
          const val = item[field]?.toString().toLowerCase();
          if (filter.type === 'contains') return val?.includes(query);
          if (filter.type === 'equals') return val === query;
          if (filter.type === 'startsWith') return val?.startsWith(query);
          if (filter.type === 'endsWith') return val?.endsWith(query);
          return true;
        });
      } else if (filter.filterType === 'number') {
        const query = filter.filter;
        result = result.filter(item => {
          const val = item[field];
          if (filter.type === 'equals') return val === query;
          if (filter.type === 'greaterThan') return val > query;
          if (filter.type === 'lessThan') return val < query;
          return true;
        });
      }
    });

    if (sortModel.length > 0) {
      const { colId, sort } = sortModel[0];
      result.sort((a, b) => {
        const valA = a[colId];
        const valB = b[colId];
        if (valA === valB) return 0;
        const multiplier = sort === 'asc' ? 1 : -1;
        return valA > valB ? multiplier : -multiplier;
      });
    }

    return result;
  };

  const updateDatasource = useCallback(() => {
    if (!gridRef.current?.api) return;

    const dataSource = {
      getRows: (params) => {
        // We Use quickFilterText directly here because updateDatasource is re-bound when it changes
        const processed = getProcessedData(params.filterModel, params.sortModel, quickFilterText);

        setTimeout(() => {
          const rowsThisPage = processed.slice(params.startRow, params.endRow);
          let lastRow = -1;
          if (processed.length <= params.endRow) {
            lastRow = processed.length;
          }
          params.successCallback(rowsThisPage, lastRow);
        }, 100);
      },
    };
    gridRef.current.api.setGridOption('datasource', dataSource);
  }, [fullData, quickFilterText]);

  // Initial datasource setup and refresh on filter change
  useEffect(() => {
    updateDatasource();
  }, [updateDatasource]);

  const gridContext = useMemo(() => ({
    pinRow,
    unpinRow
  }), [pinRow, unpinRow]);

  return (
    <div className="container">
      <header className="header">
        <h1>Employee Directory</h1>
        <p>1,000+ Records • Server-side Filtering/Sorting • Infinite Loading</p>

        <div className="search-bar">
          <Search className="search-icon" size={20} />
          <input
            type="text"
            placeholder="Search across all columns..."
            value={quickFilterText}
            onChange={(e) => setQuickFilterText(e.target.value)}
          />
        </div>
      </header>

      <div className="grid-wrapper">
        <AgGridReact
          ref={gridRef}
          theme={myTheme}
          columnDefs={colDefs}
          defaultColDef={defaultColDef}

          rowModelType="infinite"
          pagination={true}
          paginationPageSize={20}
          cacheBlockSize={20}

          pinnedTopRowData={pinnedRows}
          context={gridContext}
          animateRows={true}
        />
      </div>

      <footer className="footer">
        <p>© 2026 AG-Grid Showcase • Bare Minimum React Project</p>
      </footer>
    </div>
  );
}

export default App;
