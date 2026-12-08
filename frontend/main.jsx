import React from 'react';
import { createRoot } from 'react-dom/client';
import {SchoolApp} from './school/App.jsx';
import './school/styles.css';
const root = import.meta.hot?.data.root || createRoot(document.getElementById('root'));
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(<SchoolApp />);
