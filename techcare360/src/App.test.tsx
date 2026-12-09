import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { EnterpriseOpsPage } from './pages/EnterpriseOpsPage';
import { calculateGstFromPaise, formatINRFromPaise, rupeesToPaise } from './utils/currency';

jest.mock('./context/AuthContext', () => ({
  useAuth: jest.fn(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

jest.mock('./services/apiClient', () => ({
  ...jest.requireActual('./services/apiClient'),
  apiRequest: jest.fn()
}));

const { useAuth } = require('./context/AuthContext');
const { apiRequest } = require('./services/apiClient');

describe('TechCare 360 Frontend Security & RBAC UI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      currentUser: null,
      loading: false,
      login: jest.fn(),
      googleSignIn: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      refreshAuth: jest.fn()
    });
  });

  test('LoginPage hides sandbox test accounts and Google modal when demoAuthEnabled is false', async () => {
    apiRequest.mockResolvedValueOnce({ demoAuthEnabled: false, googleConfigured: false });

    render(
      <ThemeProvider>
        <LoginPage onBackLanding={jest.fn()} onGoRegister={jest.fn()} />
      </ThemeProvider>
    );

    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/auth/meta'));
    expect(screen.getByText(/Sign In to TechCare 360/i)).toBeInTheDocument();
    expect(screen.queryByText(/Test Role Accounts/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sign in with Google/i)).not.toBeInTheDocument();
  });

  test('RegisterPage requires Staff Invite Code when non-customer role is chosen', async () => {
    apiRequest.mockResolvedValueOnce({ staffInviteRequired: true });

    render(
      <ThemeProvider>
        <RegisterPage onBackLanding={jest.fn()} onGoLogin={jest.fn()} />
      </ThemeProvider>
    );

    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/auth/meta'));
    expect(screen.queryByText(/Staff Invite Code/i)).not.toBeInTheDocument();

    const roleSelect = screen.getByDisplayValue(/Customer \(Self-Service Portal\)/i);
    fireEvent.change(roleSelect, { target: { value: 'system_admin' } });

    expect(screen.getByText(/Staff Invite Code/i)).toBeInTheDocument();
  });

  test('EnterpriseOpsPage hides write buttons from read-only management role', async () => {
    useAuth.mockReturnValue({
      currentUser: {
        id: 'usr-mgmt-1',
        fullName: 'Sanjay VP',
        email: 'sanjay.vp@techcare360.in',
        roleKey: 'read_only_manager',
        organizationName: 'TechCare Internal Operations'
      }
    });

    apiRequest.mockResolvedValueOnce([
      {
        id: 'wf-1',
        name: 'Auto-Escalate SEV1',
        triggerEvent: 'TICKET_CREATED',
        conditionSummary: 'Priority == Critical',
        actionSummary: 'Notify Manager',
        isActive: true,
        executionCount: 12
      }
    ]);

    render(
      <ThemeProvider>
        <EnterpriseOpsPage initialTab="workflows" />
      </ThemeProvider>
    );

    await waitFor(() => expect(screen.getByText('Auto-Escalate SEV1')).toBeInTheDocument());
    expect(screen.queryByText(/Add Automation Rule/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Active' })).not.toBeInTheDocument();
  });

  test('Currency utility formats INR in en-IN with two decimals and splits GST cleanly', () => {
    expect(rupeesToPaise(125000)).toBe(12500000);
    expect(formatINRFromPaise(12500000)).toBe('₹1,25,000.00');

    const intra = calculateGstFromPaise({
      subtotalPaise: 1000000,
      taxRatePercent: 18,
      billingState: 'Tamil Nadu',
      supplierState: 'Tamil Nadu'
    });
    expect(intra.supplyType).toBe('INTRA_STATE');
    expect(intra.cgstPaise).toBe(90000);
    expect(intra.sgstPaise).toBe(90000);
    expect(intra.totalPaise).toBe(1180000);
  });
});
