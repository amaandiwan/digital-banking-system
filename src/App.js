import { BrowserRouter as Router, Routes, Route} from "react-router-dom";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import RetrieveUsername from "./pages/RetrieveUsername";
import CreateNewAccount from "./pages/CreateNewAccount";
import Dashboard from "./pages/Dashboard";
import "./App.css";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/retrieve-username" element={<RetrieveUsername />} />
        <Route path="/CreateNewAccount" element={<CreateNewAccount />} />
        <Route path="/Dashboard" element={<Dashboard />} />
      </Routes>
    </Router>
    
  );
}

export default App;