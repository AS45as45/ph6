/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Pill, 
  Package, 
  Truck, 
  FileText, 
  Wallet, 
  Users, 
  Settings, 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  AlertTriangle, 
  Calendar,
  Key,
  CheckCircle2, 
  Clock, 
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Barcode,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Filter,
  DollarSign,
  Printer,
  Save,
  History,
  UserPlus,
  FileClock,
  ShieldAlert,
  Eye,
  MapPin,
  MessageSquare,
  Send,
  Navigation,
  LifeBuoy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import localforage from 'localforage';
import { Drug, Batch, Sale, Transaction, DashboardStats, DrugType, Supplier, User, ShiftLog, ThemeConfig, SubstitutePharmacist, PatientRequest, SaleItem, Prescription, FormTemplate, SystemConfig, ExtensionRequest, ManualShortage } from './types';
import { playSound } from './lib/sounds';
import { TemplateDesigner } from './components/TemplateDesigner';

// Mock Data
const MOCK_DRUGS: Drug[] = [
  { id: '1', scientificName: 'Paracetamol', commercialName: 'Panadol', type: 'tablet', category: 'Analgesic', barcode: '123456', minStockLevel: 10 },
  { id: '2', scientificName: 'Amoxicillin', commercialName: 'Amoxil', type: 'capsule', category: 'Antibiotic', barcode: '234567', minStockLevel: 5 },
  { id: '3', scientificName: 'Ibuprofen', commercialName: 'Advil', type: 'tablet', category: 'Analgesic', barcode: '345678', minStockLevel: 8 },
  { id: '4', scientificName: 'Cetirizine', commercialName: 'Zyrtec', type: 'tablet', category: 'Antihistamine', barcode: '456789', minStockLevel: 15 },
];

const MOCK_BATCHES: Batch[] = [
  { id: 'b1', drugId: '1', batchNumber: 'BN001', supplierId: 's1', purchasePrice: 2000, sellPrice: 3000, stripsPerBox: 2, stripPrice: 1500, quantityBoxes: 20, quantityStrips: 40, productionDate: '2024-01-01', expiryDate: '2026-01-01', receivedDate: '2024-02-01' },
  { id: 'b2', drugId: '2', batchNumber: 'BN002', supplierId: 's2', purchasePrice: 5000, sellPrice: 7500, stripsPerBox: 3, stripPrice: 2500, quantityBoxes: 3, quantityStrips: 9, productionDate: '2023-06-01', expiryDate: '2024-06-01', receivedDate: '2023-07-01' },
  { id: 'b3', drugId: '3', batchNumber: 'BN003', supplierId: 's1', purchasePrice: 3000, sellPrice: 4500, stripsPerBox: 2, stripPrice: 2250, quantityBoxes: 15, quantityStrips: 30, productionDate: '2024-03-01', expiryDate: '2027-03-01', receivedDate: '2024-04-01' },
];

const MOCK_SUPPLIERS: Supplier[] = [
  { id: 's1', name: 'مذخر الأمل' },
  { id: 's2', name: 'مذخر النور' },
];

type View = 'dashboard' | 'pos' | 'drugs' | 'shortages' | 'inventory' | 'purchases' | 'prescriptions' | 'history' | 'accounting' | 'users' | 'settings' | 'requests' | 'installer';

const THEME_PRESETS = [
  { id: 'modern-dark', name: 'عصري داكن', primary: '#0f172a', secondary: '#38bdf8', type: 'modern' },
  { id: 'modern-light', name: 'عصري فاتح', primary: '#f8fafc', secondary: '#0ea5e9', type: 'modern' },
  { id: 'modern-emerald', name: 'زمردي عصري', primary: '#065f46', secondary: '#34d399', type: 'modern' },
  { id: 'traditional-emerald', name: 'زمردي تقليدي', primary: '#064e3b', secondary: '#fbbf24', type: 'traditional' },
  { id: 'traditional-royal', name: 'ملكي تقليدي', primary: '#1e3a8a', secondary: '#f59e0b', type: 'traditional' },
  { id: 'traditional-maroon', name: 'ماروني تقليدي', primary: '#7f1d1d', secondary: '#fcd34d', type: 'traditional' },
  { id: 'dual-rose', name: 'وردي وسليت', primary: '#be123c', secondary: '#334155', type: 'dual' },
  { id: 'dual-indigo', name: 'إنديجو وبنفسجي', primary: '#4338ca', secondary: '#7c3aed', type: 'dual' },
  { id: 'dual-teal', name: 'تيل وذهبي', primary: '#0d9488', secondary: '#fbbf24', type: 'dual' }
];

const RemainingTime = ({ expiryDate }: { expiryDate: string }) => {
  const [remaining, setRemaining] = useState('');
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const expiry = new Date(expiryDate).getTime();
      const diff = expiry - now;
      if (diff <= 0) {
        setRemaining('منتهي');
        clearInterval(timer);
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setRemaining(`${days} يوم | ${hours} ساعة | ${minutes} دقيقة | ${seconds} ثانية`);
    }, 1000);
    return () => clearInterval(timer);
  }, [expiryDate]);
  return <div className="font-black text-emerald-600 text-xl">{remaining}</div>;
};

export default function App() {
  const [currentView, setCurrentView] = useState<View>('installer');
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all');
  const [globalDate, setGlobalDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [actionLogs, setActionLogs] = useState<{ id: string; date: string; section: string; description: string }[]>([]);
  const [drugs, setDrugs] = useState<Drug[]>(MOCK_DRUGS);
  const [manualShortages, setManualShortages] = useState<ManualShortage[]>([]);
  const [batches, setBatches] = useState<Batch[]>(MOCK_BATCHES);
  const [suppliers, setSuppliers] = useState<Supplier[]>(MOCK_SUPPLIERS);
  const [sales, setSales] = useState<Sale[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [lastCompletedSale, setLastCompletedSale] = useState<Sale | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showSaleConfirm, setShowSaleConfirm] = useState(false);
  const [pendingPaymentMethod, setPendingPaymentMethod] = useState<'cash' | 'debt' | null>(null);
  const [showPatientRequestModal, setShowPatientRequestModal] = useState(false);
  const [cart, setCart] = useState<{ drugId: string; batchId: string; quantity: number; unit: 'box' | 'strip'; price: number }[]>([]);
  const [posSearch, setPosSearch] = useState('');
  const [patientName, setPatientName] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'amount' | null>(null);
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [shouldPrint, setShouldPrint] = useState(true);
  const [printType, setPrintType] = useState<'invoice' | 'prescription'>('invoice');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showAddDrugModal, setShowAddDrugModal] = useState(false);
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);
  const [adminAuthAction, setAdminAuthAction] = useState<(() => void) | null>(null);
  const [adminAuthPassword, setAdminAuthPassword] = useState('');
  const [adminOverrideCode, setAdminOverrideCode] = useState('1234');
  const [showEditDrugModal, setShowEditDrugModal] = useState(false);
  const [editingDrug, setEditingDrug] = useState<Drug | null>(null);
  const [newDrug, setNewDrug] = useState<any>({
    scientificName: '',
    commercialName: '',
    type: 'tablet',
    category: '',
    barcode: '',
    minStockLevel: 10,
    image: '',
    // Initial Batch Fields
    supplierId: '',
    purchasePrice: 0,
    sellPrice: 0,
    stripsPerBox: 1,
    stripPrice: 0,
    quantityBoxes: 0,
    quantityStrips: 0,
    batchNumber: 'BN-' + Math.floor(Math.random() * 10000),
    productionDate: '',
    expiryDate: ''
  });

  const [purchaseForm, setPurchaseForm] = useState({
    drugId: '',
    supplierId: '',
    newSupplierName: '',
    purchasePrice: 0,
    sellPrice: 0,
    quantityBoxes: 0,
    quantityStrips: 0,
    stripsPerBox: 1,
    batchNumber: '',
    productionDate: '',
    expiryDate: '',
    paymentMethod: 'cash' as 'cash' | 'debt'
  });

  const [showQuickStockModal, setShowQuickStockModal] = useState(false);
  const [quickStockBarcode, setQuickStockBarcode] = useState('');
  const [quickStockDrug, setQuickStockDrug] = useState<Drug | null>(null);
  const [quickStockData, setQuickStockData] = useState({
    quantityBoxes: 0,
    quantityStrips: 0,
    expiryDate: '',
    purchasePrice: 0,
    sellPrice: 0
  });

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSupplierDebtRepaymentModal, setShowSupplierDebtRepaymentModal] = useState(false);
  const [showPatientDebtRepaymentModal, setShowPatientDebtRepaymentModal] = useState(false);
  const [supplierDebtRepaymentForm, setSupplierDebtRepaymentForm] = useState({
    supplierId: '',
    amount: 0,
    status: 'جزئي' as 'جزئي' | 'كامل',
    date: new Date().toISOString().split('T')[0]
  });
  const [patientDebtRepaymentForm, setPatientDebtRepaymentForm] = useState({
    patientName: '',
    amount: 0,
    status: 'جزئي' as 'جزئي' | 'كامل',
    date: new Date().toISOString().split('T')[0]
  });
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [selectedDebtId, setSelectedDebtId] = useState<string | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<'customer' | 'supplier'>('supplier');

  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showDebtReport, setShowDebtReport] = useState(false);
  const [debtType, setDebtType] = useState<'customer' | 'supplier'>('customer');
  const [newTransaction, setNewTransaction] = useState<Partial<Transaction>>({
    type: 'income',
    category: 'مبيعات',
    amount: 0,
    description: ''
  });
  const [systemSettings, setSystemSettings] = useState({
    showDemoHints: localStorage.getItem('hasSeenDemoHints') !== 'true'
  });
  const [systemConfig, setSystemConfig] = useState<SystemConfig>({
    installerLocked: false,
    activationExpiry: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
    lastBackupDate: null,
    cashBalance: 0,
    installationDate: new Date().toISOString(),
    activationCode: 'ACT-123456',
    isInstalled: false,
    trialDays: 3,
    trialHours: 0,
    trialMinutes: 0,
    trialStartDate: null,
    isTrialActive: false,
    emergencyStatus: 'normal',
    supportMessages: [],
    communicationLogs: [],
    isSubscriptionDisabled: false,
    pharmacyId: 'PHARM-001',
    pharmacyStatus: 'active',
    systemStatus: 'normal',
    usedActivationCodes: [],
    extensionRequests: []
  });
  const [isActivated, setIsActivated] = useState(true);
  const [showBoxBalanceModal, setShowBoxBalanceModal] = useState(false);
  const [newBoxBalance, setNewBoxBalance] = useState(0);
  const [showActivationModal, setShowActivationModal] = useState(false);
  const [activationCode, setActivationCode] = useState('');
  const [installerAuthCode, setInstallerAuthCode] = useState('INSTALLER_2024');
  const [tempDeleteCode, setTempDeleteCode] = useState<string | null>(null);
  
  // New States for Login Dropdown
  const [hasLoggedInBefore, setHasLoggedInBefore] = useState(localStorage.getItem('hasLoggedInBefore') === 'true');
  const [savedUsernames, setSavedUsernames] = useState<string[]>(JSON.parse(localStorage.getItem('savedUsernames') || '[]'));
  const [showUsernameDropdown, setShowUsernameDropdown] = useState(false);

  // Support Chat State
  const [showCommunicationModal, setShowCommunicationModal] = useState(false);
  const [communicationType, setCommunicationType] = useState<'call' | 'document' | 'voice_note' | 'chat'>('chat');
  const [chatMessage, setChatMessage] = useState('');
  const [showTempCodeModal, setShowTempCodeModal] = useState(false);
  const [inputCode, setInputCode] = useState('');

  const [users, setUsers] = useState<User[]>([
    { id: 'u1', name: 'د. علي الحسيني', username: 'admin', password: 'admin', role: 'admin', phone: '07800000000', status: 'active', shiftStart: '08:00', shiftEnd: '16:00', createdAt: new Date().toISOString() },
    { id: 'u2', name: 'أحمد جاسم', username: 'pharma', password: 'pharma', role: 'pharmacist', phone: '07811111111', status: 'active', shiftStart: '16:00', shiftEnd: '00:00', createdAt: new Date().toISOString() },
    { id: 'u3', name: 'سارة محمد', username: 'cashier', password: 'cashier', role: 'cashier', phone: '07822222222', status: 'active', shiftStart: '08:00', shiftEnd: '16:00', createdAt: new Date().toISOString() },
    { id: 'u0', name: 'منصب النظام', username: 'installer', password: 'installer_secret', role: 'installer', phone: '000', status: 'active', shiftStart: '00:00', shiftEnd: '23:59', createdAt: new Date().toISOString() },
  ]);
  const [shiftLogs, setShiftLogs] = useState<ShiftLog[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(users.find(u => u.role === 'installer') || users[0]);
  const [pharmacyInfo, setPharmacyInfo] = useState({
    name: 'صيدلية الشفاء الذكية',
    address: 'بغداد - شارع فلسطين',
    phone: '07800000000'
  });
  const [theme, setTheme] = useState<ThemeConfig>({
    primaryColor: '#1e293b',
    secondaryColor: '#334155',
    fontScale: 1,
    darkMode: false
  });
  const [securityPin, setSecurityPin] = useState<string>('');
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newUser, setNewUser] = useState<Partial<User>>({ role: 'pharmacist', status: 'active', shiftStart: '08:00', shiftEnd: '16:00', username: '', password: '' });
  const [substitutes, setSubstitutes] = useState<SubstitutePharmacist[]>([]);
  const [templates, setTemplates] = useState<FormTemplate[]>([{ id: '1', name: 'افتراضي', width: '80mm', pharmacyName: 'صيدلية الأمل', pharmacyPhone: '07700000000', pharmacyAddress: 'بغداد - الكرادة', headerFontSize: 'text-base', showScientificName: true, showBoxPrice: true, showPatientName: true, showDoctorName: true, footerMessage: 'مع تمنياتنا لكم بالشفاء العاجل', margin: 'p-4', primaryColor: 'emerald-600' }]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('1');
  const [prescriptionSearch, setPrescriptionSearch] = useState('');
  const [prescriptionPaymentMethod, setPrescriptionPaymentMethod] = useState<'cash' | 'debt'>('cash');
  const [prescriptionCart, setPrescriptionCart] = useState<SaleItem[]>([]);
  const [prescriptionPatient, setPrescriptionPatient] = useState('');
  const [prescriptionDoctor, setPrescriptionDoctor] = useState('');
  const [prescriptionDiscountType, setPrescriptionDiscountType] = useState<'percent' | 'amount' | null>(null);
  const [prescriptionDiscountValue, setPrescriptionDiscountValue] = useState<number>(0);
  const [patients, setPatients] = useState<string[]>(['أحمد محمد', 'سارة علي', 'محمود حسن']);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [patientRequests, setPatientRequests] = useState<PatientRequest[]>([]);
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [newPrescription, setNewPrescription] = useState<Partial<Prescription>>({
    patientName: '',
    doctorName: '',
    items: [],
    status: 'pending'
  });
  const [newPatientRequest, setNewPatientRequest] = useState<Partial<PatientRequest>>({
    patientName: '',
    drugName: '',
    phone: '',
    status: 'pending'
  });
  const [showSubstituteModal, setShowSubstituteModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<FormTemplate | null>(null);
  const [newSubstitute, setNewSubstitute] = useState<Partial<SubstitutePharmacist>>({
    status: 'pending',
    shiftDate: new Date().toISOString().split('T')[0],
    shiftStart: '08:00',
    shiftEnd: '16:00',
  });
  const handleUpdateTheme = (updates: Partial<ThemeConfig>) => {
    const newTheme = { ...theme, ...updates };
    setTheme(newTheme);
    localStorage.setItem('theme', JSON.stringify(newTheme));
  };

  const handleUpdatePharmacyInfo = (updates: Partial<typeof pharmacyInfo>) => {
    const newInfo = { ...pharmacyInfo, ...updates };
    setPharmacyInfo(newInfo);
    localStorage.setItem('pharmacyInfo', JSON.stringify(newInfo));
  };
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<string | null>(null);
  const [confirmDeleteBatch, setConfirmDeleteBatch] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'expired' | 'nearExpiry'>('all');
  const [shortageSearch, setShortageSearch] = useState('');
  const [newManualShortage, setNewManualShortage] = useState({ name: '', barcode: '', quantity: 0 });
  const [extensionDays, setExtensionDays] = useState(0);
  const [extensionHours, setExtensionHours] = useState(0);
  const [extensionMinutes, setExtensionMinutes] = useState(0);
  const [extensionSeconds, setExtensionSeconds] = useState(0);

  // Toast sound effect
  useEffect(() => {
    if (toast) {
      playSound(toast.type);
    }
  }, [toast]);

  // Load data from localforage
  useEffect(() => {
    const loadData = async () => {
      try {
        const savedDrugs = await localforage.getItem<Drug[]>('drugs');
        const savedManualShortages = await localforage.getItem<ManualShortage[]>('manualShortages');
        const savedBatches = await localforage.getItem<Batch[]>('batches');
        const savedSales = await localforage.getItem<Sale[]>('sales');
        const savedTransactions = await localforage.getItem<Transaction[]>('transactions');
        const savedUsers = await localforage.getItem<User[]>('users');
        const savedShiftLogs = await localforage.getItem<ShiftLog[]>('shiftLogs');
        const savedSystemConfig = await localforage.getItem<SystemConfig>('systemConfig');

        if (savedDrugs) setDrugs(savedDrugs);
        if (savedManualShortages) setManualShortages(savedManualShortages);
        if (savedBatches) setBatches(savedBatches);
        if (savedSales) setSales(savedSales);
        if (savedTransactions) setTransactions(savedTransactions);
        if (savedUsers) setUsers(savedUsers);
        if (savedShiftLogs) setShiftLogs(savedShiftLogs);
        if (savedSystemConfig) {
          // Merge with defaults to handle new properties like supportMessages
          const mergedConfig = {
            ...systemConfig,
            ...savedSystemConfig,
            supportMessages: savedSystemConfig.supportMessages || []
          };
          setSystemConfig(mergedConfig);
          // Check activation
          const expiry = new Date(mergedConfig.activationExpiry);
          const now = new Date();
          
          if (savedSystemConfig.isTrialActive && savedSystemConfig.trialStartDate) {
            const trialStart = new Date(savedSystemConfig.trialStartDate);
            const trialEnd = new Date(trialStart.getTime() + (savedSystemConfig.trialDays * 24 * 60 * 60 * 1000));
            if (now > trialEnd) {
              setIsActivated(false);
            } else {
              setIsActivated(true);
            }
          } else if (now > expiry) {
            setIsActivated(false);
          } else {
            setIsActivated(true);
          }
        }
      } catch (error) {
        console.error('Error loading data from localforage', error);
      }
    };
    loadData();
  }, []);

  // Activation check and notifications
  useEffect(() => {
    const checkActivation = () => {
      const now = new Date();
      
      if (systemConfig.isTrialActive && systemConfig.trialStartDate) {
        const trialStart = new Date(systemConfig.trialStartDate);
        const trialEnd = new Date(trialStart.getTime() + (systemConfig.trialDays * 24 * 60 * 60 * 1000));
        const diffTime = trialEnd.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 0) {
          setIsActivated(false);
          setToast({ message: 'انتهت الفترة التجريبية. يرجى تفعيل النظام.', type: 'error' });
        } else {
          setIsActivated(true);
          if (diffDays <= 1) {
            setToast({ message: `تنبيه: متبقي يوم واحد على انتهاء الفترة التجريبية`, type: 'warning' });
          }
        }
        return;
      }

      const expiry = new Date(systemConfig.activationExpiry);
      const diffTime = expiry.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays <= 0) {
        setIsActivated(false);
      } else {
        setIsActivated(true);
        // User specific logic for 35 days activation
        if (diffDays === 5) {
          setToast({ message: 'تنبيه أولي: متبقي 5 أيام على انتهاء تفعيل النظام', type: 'info' });
        } else if (diffDays === 4 || diffDays === 3) {
          setToast({ message: 'تنبيه ثاني: متبقي أيام قليلة على انتهاء تفعيل النظام', type: 'warning' });
        } else if (diffDays <= 2 && diffDays > 0) {
          setToast({ message: 'تنبيه نهائي: النظام سينغلق قريباً جداً', type: 'error' });
        }
      }
    };

    checkActivation();
    const interval = setInterval(checkActivation, 1000 * 60 * 60 * 24); // Check every day
    return () => clearInterval(interval);
  }, [systemConfig.activationExpiry]);

  // Refs for auto-save to avoid interval reset
  const stateRefs = React.useRef({ drugs, manualShortages, batches, sales, transactions, users, shiftLogs, systemConfig });
  useEffect(() => {
    stateRefs.current = { drugs, manualShortages, batches, sales, transactions, users, shiftLogs, systemConfig };
  }, [drugs, manualShortages, batches, sales, transactions, users, shiftLogs, systemConfig]);

  // Auto-save data every 5 minutes
  useEffect(() => {
    const saveData = async () => {
      try {
        const current = stateRefs.current;
        await localforage.setItem('drugs', current.drugs);
        await localforage.setItem('manualShortages', current.manualShortages);
        await localforage.setItem('batches', current.batches);
        await localforage.setItem('sales', current.sales);
        await localforage.setItem('transactions', current.transactions);
        await localforage.setItem('users', current.users);
        await localforage.setItem('shiftLogs', current.shiftLogs);
        
        const newSystemConfig = { ...current.systemConfig, lastBackupDate: new Date().toISOString() };
        await localforage.setItem('systemConfig', newSystemConfig);
        setSystemConfig(newSystemConfig);
      } catch (error) {
        console.error('Error saving data to localforage', error);
      }
    };

    const interval = setInterval(saveData, 5 * 60 * 1000); // 5 minutes
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const savedLogin = localStorage.getItem('isLoggedIn');
    const savedUserId = localStorage.getItem('userId');
    const savedPharmacyInfo = localStorage.getItem('pharmacyInfo');
    const savedTheme = localStorage.getItem('theme');
    
    if (savedPharmacyInfo) {
      setPharmacyInfo(JSON.parse(savedPharmacyInfo));
    }

    if (savedTheme) {
      setTheme(JSON.parse(savedTheme));
    }

    if (savedLogin === 'true' && savedUserId) {
      const user = users.find(u => u.id === savedUserId);
      if (user) {
        setIsLoggedIn(true);
        setCurrentUser(user);
      } else {
        // If user not found, clear storage to prevent stuck state
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userId');
      }
    }
  }, []);

  // Barcode Scanning Logic
  useEffect(() => {
    if (posSearch.length >= 6) {
      const drug = drugs.find(d => d.barcode === posSearch);
      if (drug) {
        const drugBatches = batches.filter(b => b.drugId === drug.id && b.quantityStrips > 0);
        if (drugBatches.length > 0) {
          addToCart(drug, drugBatches[0], 'box');
          setPosSearch('');
          setToast({ message: `تمت إضافة ${drug.commercialName} عبر الباركود`, type: 'success' });
          setTimeout(() => setToast(null), 3000);
        } else {
          setToast({ message: `العلاج ${drug.commercialName} غير متوفر في المخزن`, type: 'error' });
          setTimeout(() => setToast(null), 3000);
          setPosSearch('');
        }
      }
    }
  }, [posSearch, drugs, batches]);

  // Shift tracking logic
  useEffect(() => {
    if (currentUser && currentUser.role !== 'installer') {
      const now = new Date();
      const [startHour, startMin] = currentUser.shiftStart.split(':').map(Number);
      const shiftStartTime = new Date();
      shiftStartTime.setHours(startHour, startMin, 0, 0);

      const isLate = now > shiftStartTime;
      const lateMinutes = isLate ? Math.floor((now.getTime() - shiftStartTime.getTime()) / 60000) : 0;

      // Only log if not already logged for today
      const today = now.toISOString().split('T')[0];
      const alreadyLogged = shiftLogs.find(log => log.userId === currentUser.id && log.date === today);

      if (!alreadyLogged) {
        const newLog: ShiftLog = {
          id: Math.random().toString(36).substr(2, 9),
          userId: currentUser.id,
          loginTime: now.toISOString(),
          isLate,
          lateMinutes,
          isOvertime: false,
          overtimeMinutes: 0,
          date: today
        };
        setShiftLogs(prev => [...prev, newLog]);
        
        if (isLate) {
          setToast({ message: `تنبيه: تم تسجيل تأخير لمدة ${lateMinutes} دقيقة`, type: 'error' });
          setTimeout(() => setToast(null), 5000);
        }
      } else {
        // Check for overtime if they are still logged in past shift end
        const [endHour, endMin] = currentUser.shiftEnd.split(':').map(Number);
        const shiftEndTime = new Date();
        shiftEndTime.setHours(endHour, endMin, 0, 0);
        
        if (now > shiftEndTime && !alreadyLogged.isOvertime) {
          const overtimeMinutes = Math.floor((now.getTime() - shiftEndTime.getTime()) / 60000);
          if (overtimeMinutes > 0) {
            setShiftLogs(prev => prev.map(log => 
              log.id === alreadyLogged.id ? { ...log, isOvertime: true, overtimeMinutes } : log
            ));
            setToast({ message: `تنبيه: تم تسجيل وقت إضافي لمدة ${overtimeMinutes} دقيقة`, type: 'success' });
            setTimeout(() => setToast(null), 5000);
          }
        }
      }
    }
  }, [currentUser]);

  // Theme effect
  useEffect(() => {
    document.documentElement.style.fontSize = `${16 * theme.fontScale}px`;
    document.documentElement.style.setProperty('--primary-color', theme.primaryColor);
    document.documentElement.style.setProperty('--secondary-color', theme.secondaryColor || theme.primaryColor);
  }, [theme.fontScale, theme.primaryColor, theme.secondaryColor]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      if (user.status === 'restricted') {
        setToast({ message: 'هذا الحساب مقيد، يرجى مراجعة الإدارة', type: 'error' });
        setTimeout(() => setToast(null), 3000);
        return;
      }
      
      if (user.role === 'installer' && systemConfig.installerLocked) {
        setToast({ message: 'حساب منصب النظام معطل حالياً. يرجى تفعيله من الإعدادات.', type: 'error' });
        setTimeout(() => setToast(null), 3000);
        return;
      }

      setIsLoggedIn(true);
      setCurrentUser(user);

      // Update saved usernames for the dropdown
      if (!savedUsernames.includes(username)) {
        const newSaved = [...savedUsernames, username];
        setSavedUsernames(newSaved);
        localStorage.setItem('savedUsernames', JSON.stringify(newSaved));
      }
      localStorage.setItem('hasLoggedInBefore', 'true');
      setHasLoggedInBefore(true);
      
      // Set initial view based on role and installation status
      if (user.role === 'installer') {
        setCurrentView(systemConfig.isInstalled ? 'dashboard' : 'installer');
      } else {
        setCurrentView('dashboard');
      }
      
      // Hide demo hints after first successful login
      if (systemSettings.showDemoHints) {
        setSystemSettings({ showDemoHints: false });
        localStorage.setItem('hasSeenDemoHints', 'true');
      }

      if (rememberMe) {
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userId', user.id);
      } else {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userId');
      }
      setUsername('');
      setPassword('');
    } else {
      setToast({ message: 'اسم المستخدم أو كلمة المرور غير صحيحة', type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const logout = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    setCurrentView('dashboard');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userId');
    
    if (!rememberMe) {
      setUsername('');
      setPassword('');
    }
  };
  
  const logAction = (section: string, description: string) => {
    setActionLogs(prev => [{
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      section,
      description
    }, ...prev]);
  };

  const formatPrice = (price?: number | null) => {
    if (price === undefined || price === null) return '0 د.ع';
    return `${price.toLocaleString('ar-IQ')} د.ع`;
  };

  const handlePriceBlur = (value: number, setter: (val: number) => void) => {
    if (value > 0 && value < 1000) {
      setter(value * 1000);
    }
  };

  const handleQuickStockScan = (barcode: string) => {
    const drug = drugs.find(d => d.barcode === barcode);
    if (drug) {
      setQuickStockDrug(drug);
      setQuickStockBarcode('');
      const drugBatches = batches.filter(b => b.drugId === drug.id).sort((a, b) => new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime());
      const latestBatch = drugBatches[0];
      if (latestBatch) {
        setQuickStockData({
          quantityBoxes: 0,
          quantityStrips: 0,
          expiryDate: latestBatch.expiryDate,
          purchasePrice: latestBatch.purchasePrice,
          sellPrice: latestBatch.sellPrice
        });
      } else {
        setQuickStockData({
          quantityBoxes: 0,
          quantityStrips: 0,
          expiryDate: '',
          purchasePrice: 0,
          sellPrice: 0
        });
      }
    } else {
      setToast({ message: 'العلاج غير موجود، يرجى إضافته أولاً', type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleAddQuickStock = () => {
    if (!quickStockDrug) return;
    
    const drugBatches = batches.filter(b => b.drugId === quickStockDrug.id);
    const latestBatch = drugBatches.length > 0 ? drugBatches[drugBatches.length - 1] : null;
    const stripsPerBox = latestBatch ? latestBatch.stripsPerBox : 1;
    const quantityStrips = (quickStockData.quantityBoxes * stripsPerBox) + quickStockData.quantityStrips;
    const quantityBoxes = Math.floor(quantityStrips / stripsPerBox);

    const newBatch: Batch = {
      id: Math.random().toString(36).substr(2, 9),
      drugId: quickStockDrug.id,
      batchNumber: `QS-${Date.now().toString().slice(-6)}`,
      supplierId: 's1',
      purchasePrice: quickStockData.purchasePrice,
      sellPrice: quickStockData.sellPrice,
      stripsPerBox: stripsPerBox,
      stripPrice: Math.round(quickStockData.sellPrice / stripsPerBox),
      quantityBoxes: quantityBoxes,
      quantityStrips: quantityStrips,
      productionDate: new Date().toISOString().split('T')[0],
      expiryDate: quickStockData.expiryDate,
      receivedDate: new Date().toISOString().split('T')[0]
    };

    setBatches([...batches, newBatch]);
    setShowQuickStockModal(false);
    setQuickStockDrug(null);
    setQuickStockData({
      quantityBoxes: 0,
      quantityStrips: 0,
      expiryDate: '',
      purchasePrice: 0,
      sellPrice: 0
    });
    setToast({ message: `تمت إضافة الكمية لـ ${quickStockDrug.commercialName} بنجاح`, type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSavePrescription = () => {
    if (!prescriptionPatient.trim() || prescriptionCart.length === 0) {
      setToast({ message: 'يرجى إدخال اسم المريض وإضافة دواء واحد على الأقل', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    const subtotal = prescriptionCart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    let finalTotal = subtotal;
    if (prescriptionDiscountType === 'percent') {
      finalTotal = subtotal - (subtotal * (prescriptionDiscountValue / 100));
    } else if (prescriptionDiscountType === 'amount') {
      finalTotal = subtotal - prescriptionDiscountValue;
    }
    finalTotal = Math.max(0, finalTotal);

    const newPrescription: Prescription = {
      id: Math.random().toString(36).substr(2, 9),
      patientName: prescriptionPatient,
      doctorName: prescriptionDoctor,
      date: new Date().toISOString(),
      items: prescriptionCart,
      total: finalTotal,
      status: 'dispensed'
    };

    setPrescriptions([...prescriptions, newPrescription]);
    
    const newSale: Sale = {
      id: newPrescription.id,
      date: newPrescription.date,
      items: prescriptionCart,
      total: finalTotal,
      paymentMethod: prescriptionPaymentMethod,
      patientName: prescriptionPatient
    };
    setSales([...sales, newSale]);

    if (prescriptionPaymentMethod === 'debt') {
      const newTransaction: Transaction = {
        id: Math.random().toString(36).substr(2, 9),
        date: new Date().toISOString(),
        type: 'sale_debt',
        amount: finalTotal,
        description: `دين على المريض: ${prescriptionPatient}`,
        category: 'ديون العملاء',
        relatedId: newSale.id
      };
      setTransactions([...transactions, newTransaction]);
    }

    if (!patients.includes(prescriptionPatient)) {
      setPatients([...patients, prescriptionPatient]);
    }
    
    logAction('المبيعات', `صرف وصفة طبية للمريض: ${prescriptionPatient}`);

    setPrescriptionCart([]);
    setPrescriptionPatient('');
    setPrescriptionDoctor('');
    setPrescriptionDiscountType(null);
    setPrescriptionDiscountValue(0);
    setToast({ message: 'تم حفظ وصرف الوصفة بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const addToPrescriptionCart = (drug: Drug, batch: Batch, unit: 'box' | 'strip' = 'box') => {
    const price = unit === 'box' ? batch.sellPrice : Math.round(batch.sellPrice / batch.stripsPerBox);
    const existing = prescriptionCart.find(item => item.batchId === batch.id && item.unit === unit);
    if (existing) {
      setPrescriptionCart(prescriptionCart.map(item => item.batchId === batch.id && item.unit === unit ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setPrescriptionCart([...prescriptionCart, { 
        drugId: drug.id, 
        batchId: batch.id, 
        quantity: 1, 
        unit: unit, 
        price: price 
      }]);
    }
  };

  useEffect(() => {
    if (prescriptionSearch.length >= 6) {
      const drug = drugs.find(d => d.barcode === prescriptionSearch);
      if (drug) {
        const drugBatches = batches.filter(b => b.drugId === drug.id && b.quantityStrips > 0);
        if (drugBatches.length > 0) {
          addToPrescriptionCart(drug, drugBatches[0]);
          setPrescriptionSearch('');
          setToast({ message: `تمت إضافة ${drug.commercialName} عبر الباركود`, type: 'success' });
          setTimeout(() => setToast(null), 3000);
        } else {
          setToast({ message: `العلاج ${drug.commercialName} غير متوفر في المخزن`, type: 'error' });
          setTimeout(() => setToast(null), 3000);
          setPrescriptionSearch('');
        }
      }
    }
  }, [prescriptionSearch, drugs, batches]);

  const handleResetLateness = (logId: string) => {
    setShiftLogs(prev => prev.map(log => 
      log.id === logId ? { ...log, isLate: false, lateMinutes: 0 } : log
    ));
    setToast({ message: 'تم تصفير التأخير بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleResetOvertime = (logId: string) => {
    setShiftLogs(prev => prev.map(log => 
      log.id === logId ? { ...log, isOvertime: false, overtimeMinutes: 0 } : log
    ));
    setToast({ message: 'تم تصفير الوقت الزائد بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddUser = () => {
    if (!newUser.name || !newUser.username || !newUser.role) return;
    
    const user: User = {
      id: Math.random().toString(36).substr(2, 9),
      name: newUser.name,
      username: newUser.username,
      password: newUser.password || '1234',
      role: newUser.role as any,
      phone: newUser.phone || '',
      status: 'active',
      shiftStart: newUser.shiftStart || '08:00',
      shiftEnd: newUser.shiftEnd || '16:00',
      createdAt: new Date().toISOString()
    };

    setUsers([...users, user]);
    setShowUserModal(false);
    setNewUser({ role: 'pharmacist', status: 'active', shiftStart: '08:00', shiftEnd: '16:00', username: '', password: '' });
    setToast({ message: 'تم إضافة المستخدم بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddSubstitute = () => {
    if (!newSubstitute.name || !newSubstitute.agreedPrice || !newSubstitute.replacedPharmacistName) {
      setToast({ message: 'يرجى ملء كافة الحقول المطلوبة', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }
    
    const substitute: SubstitutePharmacist = {
      id: Math.random().toString(36).substr(2, 9),
      name: newSubstitute.name,
      replacedPharmacistName: newSubstitute.replacedPharmacistName,
      shiftDate: newSubstitute.shiftDate || new Date().toISOString().split('T')[0],
      shiftStart: newSubstitute.shiftStart || '08:00',
      shiftEnd: newSubstitute.shiftEnd || '16:00',
      agreedPrice: newSubstitute.agreedPrice,
      status: 'pending'
    };

    setSubstitutes([...substitutes, substitute]);
    setShowSubstituteModal(false);
    setNewSubstitute({
      status: 'pending',
      shiftDate: new Date().toISOString().split('T')[0],
      shiftStart: '08:00',
      shiftEnd: '16:00',
      agreedPrice: 0,
      replacedPharmacistName: ''
    });
    setToast({ message: 'تم إضافة البديل بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddPatientRequest = () => {
    if (!newPatientRequest.patientName || !newPatientRequest.drugName) return;
    
    const request: PatientRequest = {
      id: Math.random().toString(36).substr(2, 9),
      patientName: newPatientRequest.patientName,
      drugName: newPatientRequest.drugName,
      phone: newPatientRequest.phone || '',
      note: newPatientRequest.note,
      date: new Date().toISOString(),
      status: 'pending'
    };

    setPatientRequests([...patientRequests, request]);
    setShowPatientRequestModal(false);
    setNewPatientRequest({
      patientName: '',
      drugName: '',
      phone: '',
      status: 'pending'
    });
    setToast({ message: 'تم تسجيل طلب الدواء بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDeleteUser = (userId: string) => {
    const userToDelete = users.find(u => u.id === userId);
    if (userToDelete?.role === 'installer') {
      setToast({ message: 'لا يمكن حذف منصب النظام', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    if (currentUser?.role !== 'admin' && inputCode !== tempDeleteCode) {
      setToast({ message: 'غير مخول بحذف المستخدمين', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    setUsers(users.filter(u => u.id !== userId));
    setConfirmDeleteUser(null);
    setInputCode('');
    setTempDeleteCode(null);
    setToast({ message: 'تم حذف المستخدم بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDailyReset = () => {
    if (currentUser?.role !== 'admin') {
      setToast({ message: 'هذه الصلاحية حصراً للمدير', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }
    
    // Reset daily stats, sales, and shift logs for today
    const today = new Date().toISOString().split('T')[0];
    setSales(sales.filter(s => !s.date.startsWith(today)));
    setTransactions(transactions.filter(t => !t.date.startsWith(today)));
    setShiftLogs(shiftLogs.map(log => log.date === today ? { ...log, isLate: false, lateMinutes: 0, isOvertime: false, overtimeMinutes: 0 } : log));
    
    setToast({ message: 'تم تصفير اليومية بنجاح (المبيعات، التأخير، الإضافي)', type: 'success' });
    setTimeout(() => setToast(null), 3000);
    logAction('النظام', 'تصفير اليومية بواسطة المدير');
  };

  const handleEmergencyReset = () => {
    if (currentUser?.role !== 'installer') {
      setToast({ message: 'هذه الصلاحية حصراً لمنصب النظام', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    // Emergency reset: Clear all data to fix issues
    setDrugs(MOCK_DRUGS);
    setBatches(MOCK_BATCHES);
    setSales([]);
    setTransactions([]);
    setShiftLogs([]);
    setPatientRequests([]);
    setSubstitutes([]);
    
    // Reset system config to pre-installation state
    const resetConfig: SystemConfig = {
      ...systemConfig,
      isInstalled: false,
      isTrialActive: false,
      trialStartDate: null,
      installationDate: new Date().toISOString(),
      activationExpiry: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString()
    };
    setSystemConfig(resetConfig);
    localforage.setItem('systemConfig', resetConfig);
    setCurrentView('installer');

    setToast({ message: 'تم إعادة ضبط النظام لحالة الطوارئ بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
    logAction('النظام', 'إعادة ضبط الطوارئ بواسطة منصب النظام');
  };

  const playAlertSound = (type: 'success' | 'error' | 'warning') => {
    const audio = new Audio();
    if (type === 'success') {
      audio.src = 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3';
    } else if (type === 'error') {
      audio.src = 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3';
    } else {
      audio.src = 'https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3';
    }
    audio.play().catch(() => {});
  };

  const handleUpdatePassword = (userId: string, newPassword: string) => {
    setUsers(users.map(u => u.id === userId ? { ...u, password: newPassword } : u));
    setToast({ message: 'تم تحديث كلمة المرور بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleUpdateUser = () => {
    if (!editingUser) return;
    
    if (editingUser.role === 'installer' && inputCode !== installerAuthCode) {
      setToast({ message: 'يرجى إدخال الرمز الخاص لتعديل بيانات منصب النظام', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    setUsers(users.map(u => u.id === editingUser.id ? editingUser : u));
    setShowEditUserModal(false);
    setInputCode('');
    setToast({ message: 'تم تحديث بيانات المستخدم بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleResetUserPassword = (userId: string) => {
    requireAdminAuth(() => {
      setUsers(users.map(u => u.id === userId ? { ...u, password: 'password123' } : u));
      setToast({ message: 'تم إعادة تعيين كلمة المرور إلى password123', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    });
  };

  const handlePrintList = (title: string, headers: string[], rows: any[][]) => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html dir="rtl">
          <head>
            <title>${title}</title>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap');
              body { font-family: 'Cairo', sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
              .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid ${theme.primaryColor}; padding-bottom: 20px; margin-bottom: 30px; }
              .pharmacy-info h1 { margin: 0; color: ${theme.primaryColor}; font-size: 24px; }
              .pharmacy-info p { margin: 5px 0 0; color: #64748b; font-size: 14px; }
              .report-title { text-align: center; margin-bottom: 30px; }
              .report-title h2 { margin: 0; font-size: 22px; color: #334155; background: #f1f5f9; padding: 10px; border-radius: 10px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }
              th, td { border: 1px solid #e2e8f0; padding: 12px 8px; text-align: right; }
              th { background-color: #f8fafc; font-weight: bold; color: #475569; }
              tr:nth-child(even) { background-color: #f8fafc; }
              .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px; }
              @media print {
                body { padding: 0; }
                .no-print { display: none; }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="pharmacy-info">
                <h1>${pharmacyInfo.name}</h1>
                <p>${pharmacyInfo.address} | هاتف: ${pharmacyInfo.phone}</p>
              </div>
              <div class="date-info">
                <p>التاريخ: ${new Date().toLocaleDateString('ar-IQ')}</p>
                <p>الوقت: ${new Date().toLocaleTimeString('ar-IQ')}</p>
              </div>
            </div>
            <div class="report-title">
              <h2>${title}</h2>
            </div>
            <table>
              <thead>
                <tr>
                  ${headers.map(h => `<th>${h}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${rows.map(row => `
                  <tr>
                    ${row.map(cell => `<td>${cell}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <div class="footer">
              <p>تم استخراج هذا التقرير بواسطة نظام صيدليتي الذكية</p>
            </div>
            <script>
              window.onload = () => {
                window.print();
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const handlePrintInventory = (type: 'expired' | 'nearExpiry' | 'all') => {
    let filteredBatches = batches;
    let title = 'كشف المخزون';
    
    if (type === 'expired') {
      filteredBatches = batches.filter(b => new Date(b.expiryDate) < new Date());
      title = 'كشف الأدوية منتهية الصلاحية';
    } else if (type === 'nearExpiry') {
      const threeMonthsFromNow = new Date();
      threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);
      filteredBatches = batches.filter(b => {
        const expiry = new Date(b.expiryDate);
        return expiry > new Date() && expiry < threeMonthsFromNow;
      });
      title = 'كشف الأدوية قريبة الانتهاء';
    }

    const headers = ['اسم الدواء', 'رقم الوجبة', 'الكمية (علبة)', 'تاريخ الانتهاء'];
    const rows = filteredBatches.map(b => {
      const drug = drugs.find(d => d.id === b.drugId);
      return [drug?.commercialName || 'غير معروف', b.batchNumber, b.quantityBoxes, b.expiryDate];
    });

    handlePrintList(title, headers, rows);
  };

  const handlePrintShortages = () => {
    const lowStockDrugs = drugs.filter(d => {
      const totalBoxes = batches.filter(b => b.drugId === d.id).reduce((acc, b) => acc + b.quantityBoxes, 0);
      return totalBoxes < d.minStockLevel;
    });

    const headers = ['اسم الدواء', 'الاسم العلمي', 'الكمية الحالية', 'الحد الأدنى'];
    const rows = lowStockDrugs.map(d => {
      const totalBoxes = batches.filter(b => b.drugId === d.id).reduce((acc, b) => acc + b.quantityBoxes, 0);
      return [d.commercialName, d.scientificName, totalBoxes + ' علبة', d.minStockLevel + ' علبة'];
    });

    handlePrintList('قائمة النواقص (الأدوية منخفضة المخزون)', headers, rows);
  };

  const handlePrintPurchases = () => {
    const headers = ['الدواء', 'المورد', 'الكمية', 'سعر الشراء', 'الإجمالي', 'التاريخ'];
    const rows = batches.map(batch => {
      const drug = drugs.find(d => d.id === batch.drugId);
      const supplier = MOCK_SUPPLIERS.find(s => s.id === batch.supplierId);
      return [
        drug?.commercialName || 'غير معروف',
        supplier?.name || 'غير معروف',
        batch.quantityBoxes + ' علبة',
        formatPrice(batch.purchasePrice),
        formatPrice(batch.purchasePrice * batch.quantityBoxes),
        batch.receivedDate
      ];
    });

    handlePrintList('سجل المشتريات', headers, rows);
  };

  const handlePrintPatientRequests = () => {
    const headers = ['اسم المريض', 'الدواء المطلوب', 'رقم الهاتف', 'التاريخ', 'الحالة'];
    const rows = patientRequests.map(req => [
      req.patientName,
      req.drugName,
      req.phoneNumber,
      new Date(req.date).toLocaleDateString('ar-IQ'),
      req.status === 'pending' ? 'قيد الانتظار' : req.status === 'ordered' ? 'تم الطلب' : 'تم التوفير'
    ]);

    handlePrintList('طلبات المرضى', headers, rows);
  };

  const handlePrintDebts = (type: 'customer' | 'supplier') => {
    if (type === 'customer') {
      const customerDebts = sales.filter(s => s.paymentMethod === 'debt');
      const headers = ['اسم الزبون', 'رقم الفاتورة', 'المبلغ', 'التاريخ'];
      const rows = customerDebts.map(s => [
        s.patientName || 'غير معروف',
        '#' + s.id,
        formatPrice(s.total),
        new Date(s.date).toLocaleDateString('ar-IQ')
      ]);
      handlePrintList('كشف ديون الزبائن', headers, rows);
    } else {
      const supplierDebts = transactions.filter(t => t.type === 'purchase_debt');
      const headers = ['المورد / الوصف', 'المبلغ', 'التاريخ'];
      const rows = supplierDebts.map(t => [
        t.description,
        formatPrice(t.amount),
        new Date(t.date).toLocaleDateString('ar-IQ')
      ]);
      handlePrintList('كشف ديون الموردين', headers, rows);
    }
  };

  const handleAddTransaction = () => {
    if (!newTransaction.amount || !newTransaction.description) return;
    
    const transaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      type: newTransaction.type as 'income' | 'expense',
      category: newTransaction.category || 'عام',
      amount: newTransaction.amount,
      description: newTransaction.description,
      userId: currentUser?.id || 'u1'
    };

    setTransactions([...transactions, transaction]);
    setShowTransactionModal(false);
    setNewTransaction({ type: 'income', category: 'مبيعات', amount: 0, description: '' });
    setToast({ message: 'تم تسجيل الحركة المالية بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const validatePhone = (phone: string) => {
    return /^07[789]\d{8}$/.test(phone);
  };

  const deleteBatch = (batchId: string) => {
    setConfirmDeleteBatch(batchId);
  };

  const confirmDeleteBatchAction = (batchId: string) => {
    setBatches(batches.filter(b => b.id !== batchId));
    setConfirmDeleteBatch(null);
    setToast({ message: 'تم حذف الوجبة بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const deleteDrug = (drugId: string) => {
    setDrugs(drugs.filter(d => d.id !== drugId));
    setBatches(batches.filter(b => b.drugId !== drugId));
    setConfirmDelete(null);
    setToast({ message: 'تم حذف العلاج بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAdminAuth = () => {
    if (adminAuthPassword === adminOverrideCode || currentUser?.role === 'admin') {
      if (adminAuthAction) adminAuthAction();
      setShowAdminAuthModal(false);
      setAdminAuthPassword('');
      setAdminAuthAction(null);
      // Generate a new code after successful use if it was used by a non-admin
      if (currentUser?.role !== 'admin') {
        setAdminOverrideCode(Math.floor(1000 + Math.random() * 9000).toString());
      }
    } else {
      setToast({ message: 'الرمز غير صحيح', type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const requireAdminAuth = (action: () => void) => {
    if (currentUser?.role === 'admin') {
      action(); // Admin can do it directly
    } else {
      setAdminAuthAction(() => action);
      setShowAdminAuthModal(true);
    }
  };

  const handleClearCustomerDebt = (saleId?: string, customerName?: string) => {
    requireAdminAuth(() => {
      let amountPaid = 0;
      let description = '';

      if (saleId) {
        const sale = sales.find(s => s.id === saleId);
        if (sale) {
          amountPaid = sale.total - (sale.paidAmount || 0);
          description = `تسديد دين للزبون: ${sale.patientName || 'زبون عام'}`;
          setSales(sales.map(s => s.id === saleId ? { ...s, paymentMethod: 'cash', paidAmount: sale.total } : s));
        }
      } else if (customerName) {
        const customerSales = sales.filter(s => s.patientName === customerName && s.paymentMethod === 'debt');
        amountPaid = customerSales.reduce((acc, s) => acc + (s.total - (s.paidAmount || 0)), 0);
        description = `تسديد كافة ديون الزبون: ${customerName}`;
        setSales(sales.map(s => s.patientName === customerName && s.paymentMethod === 'debt' ? { ...s, paymentMethod: 'cash', paidAmount: s.total } : s));
      } else {
        const allDebtSales = sales.filter(s => s.paymentMethod === 'debt');
        amountPaid = allDebtSales.reduce((acc, s) => acc + (s.total - (s.paidAmount || 0)), 0);
        description = `تسديد كافة ديون الزبائن`;
        setSales(sales.map(s => s.paymentMethod === 'debt' ? { ...s, paymentMethod: 'cash', paidAmount: s.total } : s));
      }

      if (amountPaid > 0) {
        const paymentTransaction: Transaction = {
          id: Math.random().toString(36).substr(2, 9),
          date: new Date().toISOString(),
          type: 'sale_debt_payment',
          amount: amountPaid,
          description: `${description} - استلام دفعة من مريض بقيمة ${formatPrice(amountPaid)}`,
          category: 'تسديد ديون',
          userId: currentUser?.id
        };
        setTransactions(prev => [...prev, paymentTransaction]);
        
        // Update Cash Balance
        const newConfig = { ...systemConfig, cashBalance: systemConfig.cashBalance + amountPaid };
        setSystemConfig(newConfig);
        localforage.setItem('systemConfig', newConfig);
      }

      setToast({ message: 'تم تصفير الديون بنجاح', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    });
  };

  const handlePayDebt = () => {
    if (!selectedDebtId || paymentAmount <= 0) return;
    
    requireAdminAuth(() => {
      if (paymentTarget === 'supplier') {
        const debtTransaction = transactions.find(t => t.id === selectedDebtId);
        if (debtTransaction) {
          const paymentTransaction: Transaction = {
            id: Math.random().toString(36).substr(2, 9),
            date: new Date().toISOString(),
            type: 'purchase_debt_payment',
            amount: paymentAmount,
            description: `تسديد دفعة مالية للمورد: ${debtTransaction.description.split('(')[1]?.replace(')', '') || 'مورد غير معروف'} - المبلغ: ${formatPrice(paymentAmount)}`,
            category: 'تسديد ديون',
            userId: currentUser?.id
          };

          setTransactions(prev => {
            let updatedTransactions = prev;
            if (paymentAmount >= debtTransaction.amount) {
              // Fully paid, remove debt
              updatedTransactions = prev.filter(t => t.id !== selectedDebtId);
            } else {
              // Partially paid, reduce debt
              updatedTransactions = prev.map(t => 
                t.id === selectedDebtId 
                  ? { ...t, amount: t.amount - paymentAmount } 
                  : t
              );
            }
            return [...updatedTransactions, paymentTransaction];
          });

          // Update Cash Balance (Withdrawal for supplier payment)
          const newConfig = { ...systemConfig, cashBalance: systemConfig.cashBalance - paymentAmount };
          setSystemConfig(newConfig);
          localforage.setItem('systemConfig', newConfig);
        }
      } else {
        const sale = sales.find(s => s.id === selectedDebtId);
        if (sale) {
          const remainingDebt = sale.total - (sale.paidAmount || 0);
          const actualPayment = Math.min(paymentAmount, remainingDebt);
          
          setSales(sales.map(s => {
            if (s.id === selectedDebtId) {
              const newPaidAmount = (s.paidAmount || 0) + actualPayment;
              return { 
                ...s, 
                paidAmount: newPaidAmount,
                paymentMethod: newPaidAmount >= s.total ? 'cash' : 'debt'
              };
            }
            return s;
          }));

          // Add payment transaction
          const paymentTransaction: Transaction = {
            id: Math.random().toString(36).substr(2, 9),
            date: new Date().toISOString(),
            type: 'income',
            amount: actualPayment,
            description: `تسديد دين للزبون: ${sale.patientName || 'زبون عام'}`,
            category: 'تسديد ديون'
          };
          setTransactions(prev => [...prev, paymentTransaction]);

          // Update Cash Balance (Deposit for customer payment)
          const newConfig = { ...systemConfig, cashBalance: systemConfig.cashBalance + actualPayment };
          setSystemConfig(newConfig);
          localforage.setItem('systemConfig', newConfig);
        }
      }
      
      setShowPaymentModal(false);
      setPaymentAmount(0);
      setSelectedDebtId(null);
      setToast({ message: 'تم تسديد المبلغ بنجاح', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    });
  };

  const handleSupplierRepayment = () => {
    if (!supplierDebtRepaymentForm.supplierId || supplierDebtRepaymentForm.amount <= 0) {
      setToast({ message: 'يرجى اختيار المورد وتحديد المبلغ', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    requireAdminAuth(() => {
      const supplier = suppliers.find(s => s.id === supplierDebtRepaymentForm.supplierId);
      const paymentTransaction: Transaction = {
        id: Math.random().toString(36).substr(2, 9),
        date: new Date(supplierDebtRepaymentForm.date).toISOString(),
        type: 'purchase_debt_payment',
        amount: supplierDebtRepaymentForm.amount,
        description: `تسديد دين للمورد: ${supplier?.name || 'مورد غير معروف'} (الحالة: ${supplierDebtRepaymentForm.status})`,
        category: 'تسديد ديون',
        userId: currentUser?.id
      };

      setTransactions(prev => [...prev, paymentTransaction]);

      // Update Cash Balance (Withdrawal)
      const newConfig = { ...systemConfig, cashBalance: systemConfig.cashBalance - supplierDebtRepaymentForm.amount };
      setSystemConfig(newConfig);
      localforage.setItem('systemConfig', newConfig);

      setShowSupplierDebtRepaymentModal(false);
      setSupplierDebtRepaymentForm({
        supplierId: '',
        amount: 0,
        status: 'جزئي',
        date: new Date().toISOString().split('T')[0]
      });
      setToast({ message: 'تم تسجيل تسديد الدين بنجاح (سحب من الرصيد)', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    });
  };

  const handlePatientRepayment = () => {
    if (!patientDebtRepaymentForm.patientName || patientDebtRepaymentForm.amount <= 0) {
      setToast({ message: 'يرجى إدخال اسم المريض وتحديد المبلغ', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    requireAdminAuth(() => {
      const paymentTransaction: Transaction = {
        id: Math.random().toString(36).substr(2, 9),
        date: new Date(patientDebtRepaymentForm.date).toISOString(),
        type: 'sale_debt_payment',
        amount: patientDebtRepaymentForm.amount,
        description: `تسديد دين من المريض: ${patientDebtRepaymentForm.patientName} (الحالة: ${patientDebtRepaymentForm.status})`,
        category: 'تسديد ديون',
        userId: currentUser?.id
      };

      setTransactions(prev => [...prev, paymentTransaction]);

      // Update Cash Balance (Deposit)
      const newConfig = { ...systemConfig, cashBalance: systemConfig.cashBalance + patientDebtRepaymentForm.amount };
      setSystemConfig(newConfig);
      localforage.setItem('systemConfig', newConfig);

      setShowPatientDebtRepaymentModal(false);
      setPatientDebtRepaymentForm({
        patientName: '',
        amount: 0,
        status: 'جزئي',
        date: new Date().toISOString().split('T')[0]
      });
      setToast({ message: 'تم تسجيل استلام الدين بنجاح (إيداع في الرصيد)', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    });
  };

  const handleClearSupplierDebt = (transactionId?: string) => {
    requireAdminAuth(() => {
      let amountPaid = 0;
      let description = '';

      if (transactionId) {
        const t = transactions.find(t => t.id === transactionId);
        if (t) {
          amountPaid = t.amount;
          description = `تسديد دين للمورد: ${t.description.split('(')[1]?.replace(')', '') || 'مورد غير معروف'}`;
          setTransactions(prev => prev.filter(tr => tr.id !== transactionId));
        }
      } else {
        const debtTransactions = transactions.filter(t => t.type === 'purchase_debt');
        amountPaid = debtTransactions.reduce((acc, t) => acc + t.amount, 0);
        description = `تسديد كافة ديون الموردين`;
        setTransactions(prev => prev.filter(t => t.type !== 'purchase_debt'));
      }

      if (amountPaid > 0) {
        const paymentTransaction: Transaction = {
          id: Math.random().toString(36).substr(2, 9),
          date: new Date().toISOString(),
          type: 'purchase_debt_payment',
          amount: amountPaid,
          description: `${description} - تصفية حساب كاملة بقيمة ${formatPrice(amountPaid)}`,
          category: 'تسديد ديون',
          userId: currentUser?.id
        };
        setTransactions(prev => {
          const filtered = transactionId 
            ? prev.filter(tr => tr.id !== transactionId)
            : prev.filter(t => t.type !== 'purchase_debt');
          return [...filtered, paymentTransaction];
        });

        // Update Cash Balance (Withdrawal for supplier payment)
        const newConfig = { ...systemConfig, cashBalance: systemConfig.cashBalance - amountPaid };
        setSystemConfig(newConfig);
        localforage.setItem('systemConfig', newConfig);
      }

      setToast({ message: 'تم تصفير ديون الموردين بنجاح', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    });
  };

  const handleAddDrug = () => {
    if (!newDrug.commercialName || !newDrug.scientificName || !newDrug.purchasePrice || !newDrug.sellPrice) {
      setToast({ message: 'يرجى ملء كافة الحقول المطلوبة (الاسم، السعر، الكمية)', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    const drugId = Math.random().toString(36).substr(2, 9);
    
    const drug: Drug = {
      id: drugId,
      scientificName: newDrug.scientificName,
      commercialName: newDrug.commercialName,
      type: newDrug.type,
      category: newDrug.category,
      barcode: newDrug.barcode,
      minStockLevel: newDrug.minStockLevel,
      image: newDrug.image
    };

    const batch: Batch = {
      id: Math.random().toString(36).substr(2, 9),
      drugId: drugId,
      batchNumber: newDrug.batchNumber,
      supplierId: newDrug.supplierId || 's1', // Default to first supplier if not set
      purchasePrice: Number(newDrug.purchasePrice),
      sellPrice: Number(newDrug.sellPrice),
      stripsPerBox: Number(newDrug.stripsPerBox),
      stripPrice: Number(newDrug.stripPrice) || Math.round(newDrug.sellPrice / newDrug.stripsPerBox),
      quantityBoxes: Number(newDrug.quantityBoxes),
      quantityStrips: (Number(newDrug.quantityBoxes) * Number(newDrug.stripsPerBox)) + Number(newDrug.quantityStrips || 0),
      productionDate: newDrug.productionDate,
      expiryDate: newDrug.expiryDate,
      receivedDate: new Date().toISOString().split('T')[0]
    };

    setDrugs([...drugs, drug]);
    setBatches([...batches, batch]);
    logAction('المخزون', `إضافة دواء جديد: ${newDrug.commercialName}`);
    
    // Add transaction
    const transaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      type: 'expense',
      amount: Number(newDrug.purchasePrice) * Number(newDrug.quantityBoxes),
      description: `شراء وإضافة علاج جديد: ${newDrug.commercialName}`,
      category: 'مشتريات'
    };
    setTransactions([...transactions, transaction]);

    setShowAddDrugModal(false);
    setNewDrug({
      scientificName: '',
      commercialName: '',
      type: 'tablet',
      category: '',
      barcode: '',
      minStockLevel: 10,
      image: '',
      supplierId: '',
      purchasePrice: 0,
      sellPrice: 0,
      stripsPerBox: 1,
      stripPrice: 0,
      quantityBoxes: 0,
      batchNumber: 'BN-' + Math.floor(Math.random() * 10000),
      productionDate: '',
      expiryDate: ''
    });
    setToast({ message: 'تمت إضافة العلاج والكمية بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleUpdateDrug = () => {
    if (!editingDrug) return;
    setDrugs(drugs.map(d => d.id === editingDrug.id ? editingDrug : d));
    logAction('المخزون', `تعديل بيانات دواء: ${editingDrug.commercialName}`);
    setShowEditDrugModal(false);
    setEditingDrug(null);
    setToast({ message: 'تم تحديث بيانات العلاج بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const exportBackup = () => {
    const data = {
      drugs,
      batches,
      suppliers,
      sales,
      transactions,
      version: '1.0',
      date: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pharmacy_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setToast({ message: 'تم تصدير النسخة الاحتياطية بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseForm.drugId || !purchaseForm.batchNumber || (purchaseForm.quantityBoxes <= 0 && purchaseForm.quantityStrips <= 0)) {
      setToast({ message: 'يرجى ملء كافة الحقول المطلوبة بشكل صحيح', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    const stripsPerBox = purchaseForm.stripsPerBox || 1;
    const stripPrice = Math.round(purchaseForm.sellPrice / stripsPerBox);
    const quantityStrips = (purchaseForm.quantityBoxes * stripsPerBox) + purchaseForm.quantityStrips;
    const quantityBoxes = Math.floor(quantityStrips / stripsPerBox);

    let supplierId = purchaseForm.supplierId;
    if (supplierId === 'new' && purchaseForm.newSupplierName) {
      const newSupplier: Supplier = {
        id: Math.random().toString(36).substr(2, 9),
        name: purchaseForm.newSupplierName
      };
      setSuppliers([...suppliers, newSupplier]);
      supplierId = newSupplier.id;
    }

    const newBatch: Batch = {
      id: Math.random().toString(36).substr(2, 9),
      drugId: purchaseForm.drugId,
      batchNumber: purchaseForm.batchNumber,
      supplierId: supplierId,
      purchasePrice: Number(purchaseForm.purchasePrice),
      sellPrice: Number(purchaseForm.sellPrice),
      stripsPerBox: stripsPerBox,
      stripPrice,
      quantityBoxes: quantityBoxes,
      quantityStrips,
      productionDate: purchaseForm.productionDate,
      expiryDate: purchaseForm.expiryDate,
      receivedDate: new Date().toISOString().split('T')[0]
    };

    setBatches([...batches, newBatch]);
    logAction('المشتريات', `إضافة وجبة دواء جديدة: ${drugs.find(d => d.id === purchaseForm.drugId)?.commercialName}`);
    
    // Add transaction
    const transaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      type: purchaseForm.paymentMethod === 'debt' ? 'purchase_debt' : 'expense',
      amount: Number(purchaseForm.purchasePrice) * Number(purchaseForm.quantityBoxes),
      description: `شراء وجبة دواء: ${drugs.find(d => d.id === purchaseForm.drugId)?.commercialName} (${MOCK_SUPPLIERS.find(s => s.id === purchaseForm.supplierId)?.name || 'مورد غير معروف'})`,
      category: 'مشتريات',
      relatedId: purchaseForm.supplierId
    };
    setTransactions([...transactions, transaction]);

    setPurchaseForm({
      drugId: '',
      supplierId: '',
      purchasePrice: 0,
      sellPrice: 0,
      quantityBoxes: 0,
      quantityStrips: 0,
      stripsPerBox: 1,
      batchNumber: '',
      productionDate: '',
      expiryDate: '',
      paymentMethod: 'cash'
    });
    setToast({ message: 'تمت إضافة الوجبة بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  // Dashboard Stats Calculation
  const stats: DashboardStats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = sales.filter(s => s.date.startsWith(today)).reduce((acc, s) => acc + s.total, 0);
    const todayExpenses = transactions.filter(t => (t.type === 'expense' || t.type === 'purchase_debt') && t.date.startsWith(today)).reduce((acc, t) => acc + t.amount, 0);
    const todayInvoices = sales.filter(s => s.date.startsWith(today)).length;
    
    const lowStock = drugs.filter(d => {
      const totalBoxes = batches.filter(b => b.drugId === d.id).reduce((acc, b) => acc + b.quantityBoxes, 0);
      return totalBoxes < d.minStockLevel;
    }).length;

    const expired = batches.filter(b => new Date(b.expiryDate) < new Date()).length;
    const nearExpiry = batches.filter(b => {
      const expiry = new Date(b.expiryDate);
      const threeMonthsFromNow = new Date();
      threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);
      return expiry > new Date() && expiry < threeMonthsFromNow;
    }).length;

    const totalCustomerDebt = transactions.filter(t => t.type === 'sale_debt').reduce((acc, t) => acc + t.amount, 0) - 
                              transactions.filter(t => t.type === 'sale_debt_payment').reduce((acc, t) => acc + t.amount, 0);
    const totalSupplierDebt = transactions.filter(t => t.type === 'purchase_debt').reduce((acc, t) => acc + t.amount, 0) - 
                              transactions.filter(t => t.type === 'purchase_debt_payment').reduce((acc, t) => acc + t.amount, 0);
    
    // Accrual-based Income: All sales + other income (excluding debt payments to avoid double counting)
    const totalIncome = sales.reduce((acc, s) => acc + s.total, 0) + 
                        transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    
    // Accrual-based Expenses: All expenses + all purchase debts (excluding debt payments to avoid double counting)
    const totalExpenses = transactions.filter(t => t.type === 'expense' || t.type === 'purchase_debt').reduce((acc, t) => acc + t.amount, 0);

    // Calculate top selling drug
    const drugSalesCount: Record<string, number> = {};
    sales.forEach(s => {
      s.items.forEach(item => {
        drugSalesCount[item.drugId] = (drugSalesCount[item.drugId] || 0) + item.quantity;
      });
    });
    
    let topDrugId = '';
    let maxSales = 0;
    Object.entries(drugSalesCount).forEach(([drugId, count]) => {
      if (count > maxSales) {
        maxSales = count;
        topDrugId = drugId;
      }
    });
    const topDrug = drugs.find(d => d.id === topDrugId);

    return {
      dailySales: todaySales,
      dailyExpenses: todayExpenses,
      invoiceCount: todayInvoices,
      lowStockCount: lowStock,
      expiredCount: expired,
      nearExpiryCount: nearExpiry,
      topSellingDrug: topDrug ? topDrug.commercialName : 'لا يوجد مبيعات',
      totalCustomerDebt,
      totalSupplierDebt,
      netIncome: totalIncome - totalExpenses
    };
  }, [sales, transactions, drugs, batches]);

  const navItems = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { id: 'pos', label: 'نقطة البيع', icon: ShoppingCart },
    { id: 'drugs', label: 'الأدوية', icon: Pill },
    { id: 'shortages', label: 'النواقص', icon: AlertTriangle },
    { id: 'inventory', label: 'المخزون', icon: Package },
    { id: 'purchases', label: 'المشتريات', icon: Truck },
    { id: 'prescriptions', label: 'الوصفات', icon: FileText },
    { id: 'history', label: 'التاريخ', icon: FileClock },
    { id: 'requests', label: 'طلبات المرضى', icon: UserPlus },
    { id: 'accounting', label: 'الحسابات', icon: Wallet, adminOnly: true },
    { id: 'users', label: 'المستخدمين', icon: Users, adminOnly: true },
    { id: 'settings', label: 'الإعدادات', icon: Settings, adminOnly: true },
    { id: 'installer', label: 'منصب النظام', icon: ShieldAlert, installerOnly: true },
  ].filter(item => {
    if (item.installerOnly) return currentUser?.role === 'installer';
    if (item.adminOnly) return currentUser?.role === 'admin' || currentUser?.role === 'installer';
    return true; // Allow installer to see pharmacy views
  });

  const addToCart = (drug: Drug, batch: Batch, unit: 'box' | 'strip' = 'box') => {
    // Check if adding this item would leave less than 1 box in stock
    const drugBatches = batches.filter(b => b.drugId === drug.id);
    const totalStrips = drugBatches.reduce((acc, b) => acc + b.quantityStrips, 0);
    
    // Calculate how many strips are already in cart for this drug
    const stripsInCart = cart
      .filter(item => item.drugId === drug.id)
      .reduce((acc, item) => {
        const b = batches.find(batch => batch.id === item.batchId);
        if (!b) return acc;
        return acc + (item.unit === 'box' ? item.quantity * b.stripsPerBox : item.quantity);
      }, 0);

    const stripsToAdd = unit === 'box' ? batch.stripsPerBox : 1;
    const price = unit === 'box' ? batch.sellPrice : Math.round(batch.sellPrice / batch.stripsPerBox);
    
    // The user wants to keep at least 1 box (stripsPerBox strips)
    if (totalStrips - (stripsInCart + stripsToAdd) < batch.stripsPerBox) {
      setToast({ message: `عذراً، يجب إبقاء علبة واحدة على الأقل من ${drug.commercialName} في المخزن`, type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    const existing = cart.find(item => item.batchId === batch.id && item.unit === unit);
    if (existing) {
      setCart(cart.map(item => item.batchId === batch.id && item.unit === unit ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { 
        drugId: drug.id, 
        batchId: batch.id, 
        quantity: 1, 
        unit: unit, 
        price: price 
      }]);
      logAction('المبيعات', `إضافة دواء إلى السلة: ${drug.commercialName}`);
    }
  };

  const removeFromCart = (batchId: string, unit: 'box' | 'strip') => {
    setCart(cart.filter(item => !(item.batchId === batchId && item.unit === unit)));
  };

  const completeSale = (paymentMethod: 'cash' | 'debt') => {
    if (cart.length === 0) return;

    if (paymentMethod === 'debt' && !patientName.trim()) {
      setToast({ message: 'يرجى إدخال اسم المريض لتسجيل الدين', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    setPendingPaymentMethod(paymentMethod);
    setShowSaleConfirm(true);
  };

  const finalizeSale = () => {
    if (!pendingPaymentMethod) return;
    const paymentMethod = pendingPaymentMethod;
    
    const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    let discount = 0;
    if (discountType === 'percent') {
      discount = (subtotal * discountValue) / 100;
    } else if (discountType === 'amount') {
      discount = discountValue;
    }
    const total = Math.max(0, subtotal - discount);

    const newSale: Sale = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      items: cart,
      total,
      paymentMethod,
      patientName: patientName || undefined
    };

    // Add to Prescriptions (History)
    const newPrescription: Prescription = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      patientName: patientName || 'غير معروف',
      items: cart,
      total: total,
      status: 'dispensed'
    };
    setPrescriptions([...prescriptions, newPrescription]);

    // Update Inventory (FIFO logic would go here, but for demo we just subtract from the specific batch)
    const updatedBatches = batches.map(b => {
      const cartItem = cart.find(item => item.batchId === b.id);
      if (cartItem) {
        if (cartItem.unit === 'box') {
          return { ...b, quantityBoxes: b.quantityBoxes - cartItem.quantity, quantityStrips: b.quantityStrips - (cartItem.quantity * b.stripsPerBox) };
        } else {
          return { ...b, quantityStrips: b.quantityStrips - cartItem.quantity, quantityBoxes: Math.floor((b.quantityStrips - cartItem.quantity) / b.stripsPerBox) };
        }
      }
      return b;
    });

    setBatches(updatedBatches);
    
    // Update System Config (Cash Balance)
    if (paymentMethod === 'cash') {
      const newConfig = { ...systemConfig, cashBalance: systemConfig.cashBalance + total };
      setSystemConfig(newConfig);
      localforage.setItem('systemConfig', newConfig);
    }

    setSales([...sales, newSale]);
    setCart([]);
    setPatientName('');
    setDiscountType(null);
    setDiscountValue(0);
    setShowSaleConfirm(false);
    setPendingPaymentMethod(null);
    
    if (shouldPrint) {
      setLastCompletedSale(newSale);
      setShowPrintModal(true);
    } else {
      setToast({ message: 'تمت عملية البيع بنجاح!', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleSetBoxBalance = () => {
    if (newBoxBalance < 0) return;
    const newConfig = { ...systemConfig, cashBalance: newBoxBalance };
    setSystemConfig(newConfig);
    localforage.setItem('systemConfig', newConfig);
    setShowBoxBalanceModal(false);
    setToast({ message: 'تم تحديث رصيد الصندوق بنجاح', type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleActivation = (e: React.FormEvent) => {
    e.preventDefault();
    // Activation logic: must match the code set by the installer
    if (activationCode === systemConfig.activationCode) {
      const newExpiry = new Date();
      newExpiry.setDate(newExpiry.getDate() + 35); // 35 days from now
      
      const newConfig: SystemConfig = { 
        ...systemConfig, 
        activationExpiry: newExpiry.toISOString(),
        isTrialActive: false, // End trial on full activation
        trialStartDate: null
      };
      setSystemConfig(newConfig);
      localforage.setItem('systemConfig', newConfig);
      
      setIsActivated(true);
      setActivationCode('');
      setToast({ message: 'تم تفعيل النظام بنجاح لمدة 35 يوم', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    } else {
      setToast({ message: 'رمز التفعيل غير صحيح', type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100" dir="rtl">
        <form onSubmit={handleLogin} className="bg-white p-8 rounded-2xl shadow-lg w-96 space-y-4">
          <div className="w-20 h-20 bg-primary-theme rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary-theme/20">
            <Pill size={40} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-center text-slate-800">تسجيل الدخول للنظام</h1>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 mr-2">اسم المستخدم</label>
              <div className="relative">
                <input
                  type="text"
                  list="usernames-list"
                  placeholder="أدخل أو اختر اسم المستخدم..."
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-primary-theme bg-white"
                />
                <datalist id="usernames-list">
                  {[...new Set(savedUsernames)].map(u => (
                    <option key={`user-opt-${u}`} value={u} />
                  ))}
                  <option value="admin" />
                  <option value="installer" />
                </datalist>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 mr-2">كلمة المرور</label>
              <input
                type="password"
                placeholder="أدخل كلمة المرور..."
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full border border-slate-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-primary-theme"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={e => setRememberMe(e.target.checked)}
              className="rounded text-primary-theme focus:ring-primary-theme"
            />
            حفظ بيانات الدخول
          </label>
          <button type="submit" className="w-full bg-primary-theme text-white py-3 rounded-xl font-bold text-lg hover:bg-primary-theme-dark transition-all shadow-lg shadow-primary-theme/20">
            دخول للنظام
          </button>
          
          {systemSettings.showDemoHints && (
            <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
              <p className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-wider">بيانات الدخول التجريبية</p>
              <div className="grid grid-cols-1 gap-2">
                <div className="flex justify-between items-center text-xs p-2 bg-white rounded-lg border border-slate-100">
                  <span className="font-bold text-slate-700">مدير النظام:</span>
                  <code className="bg-slate-100 px-1 rounded text-primary-theme-dark">admin / admin</code>
                </div>
                <div className="flex justify-between items-center text-xs p-2 bg-white rounded-lg border border-slate-100">
                  <span className="font-bold text-slate-700">منصب النظام:</span>
                  <code className="bg-slate-100 px-1 rounded text-primary-theme-dark">installer / installer_secret</code>
                </div>
              </div>
            </div>
          )}
        </form>
        {toast && (
          <div className={`fixed bottom-8 right-8 p-4 rounded-2xl shadow-xl font-bold text-white z-50 ${toast.type === 'error' ? 'bg-rose-500' : 'bg-emerald-500'}`}>
            {toast.message}
          </div>
        )}
      </div>
    );
  }

  // If logged in as installer and system NOT installed, show installation wizard
  if (currentUser?.role === 'installer' && !systemConfig.isInstalled) {
    return (
      <div className="min-h-screen bg-emerald-50 flex items-center justify-center p-4" dir="rtl">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-emerald-200 p-12 rounded-[2.5rem] shadow-2xl text-center max-w-2xl w-full relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500" />
          
          <div className="w-24 h-24 bg-emerald-500 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-emerald-500/30 rotate-3">
            <Plus size={48} className="text-white" />
          </div>
          
          <h2 className="text-4xl font-black text-slate-800 mb-4">تنصيب النظام الجديد</h2>
          <p className="text-slate-500 mb-10 text-lg leading-relaxed">أهلاً بك في معالج تنصيب نظام الصيدلية الذكي. قم بضبط الفترة التجريبية ثم اضغط على الزر أدناه لتهيئة النظام وتفعيله لأول مرة.</p>
          
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 shadow-inner text-right">
                <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">إعدادات الفترة التجريبية</label>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">الأيام</label>
                    <input type="number" value={systemConfig.trialDays} onChange={(e) => setSystemConfig({...systemConfig, trialDays: Number(e.target.value)})} className="w-full border-2 border-slate-200 rounded-2xl py-4 px-4 outline-none focus:border-emerald-500 font-black text-xl text-emerald-600" />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">الساعات</label>
                    <input type="number" value={systemConfig.trialHours} onChange={(e) => setSystemConfig({...systemConfig, trialHours: Number(e.target.value)})} className="w-full border-2 border-slate-200 rounded-2xl py-4 px-4 outline-none focus:border-emerald-500 font-black text-xl text-emerald-600" />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">الدقائق</label>
                    <input type="number" value={systemConfig.trialMinutes} onChange={(e) => setSystemConfig({...systemConfig, trialMinutes: Number(e.target.value)})} className="w-full border-2 border-slate-200 rounded-2xl py-4 px-4 outline-none focus:border-emerald-500 font-black text-xl text-emerald-600" />
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-3 font-medium">سيتمكن الزبون من استخدام النظام لهذه المدة قبل طلب رمز التفعيل الرسمي.</p>
              </div>

              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 shadow-inner text-right flex flex-col justify-between">
                <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">تحديد موقع الصيدلية (GPS)</label>
                <button 
                  onClick={() => {
                    if (navigator.geolocation) {
                      navigator.geolocation.getCurrentPosition((position) => {
                        setSystemConfig({
                          ...systemConfig,
                          location: {
                            lat: position.coords.latitude,
                            lng: position.coords.longitude
                          }
                        });
                        setToast({ message: 'تم التقاط الموقع بنجاح', type: 'success' });
                        setTimeout(() => setToast(null), 3000);
                      }, () => {
                        setToast({ message: 'فشل التقاط الموقع، يرجى تفعيل الـ GPS', type: 'error' });
                        setTimeout(() => setToast(null), 3000);
                      });
                    }
                  }}
                  className={`w-full py-4 rounded-2xl font-black flex items-center justify-center gap-3 transition-all ${systemConfig.location ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-500' : 'bg-white text-slate-600 border-2 border-slate-200 hover:border-emerald-500'}`}
                >
                  <MapPin size={24} />
                  {systemConfig.location ? 'تم تحديد الموقع' : 'التقاط الموقع الحالي'}
                </button>
                <p className="text-xs text-slate-400 mt-3 font-medium">يساعد الموقع الملاحي المنصب في الوصول للصيدلية بدقة مستقبلاً.</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 text-right">
              <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                <Users size={20} className="text-emerald-500" />
                إدارة المستخدمين الأولية
              </h3>
              <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                {users.filter(u => u.role !== 'installer').map(user => (
                  <div key={user.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center font-bold text-emerald-600 border border-emerald-100">
                        {user.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.role === 'admin' ? 'مدير' : 'موظف'}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        setEditingUser(user);
                        setShowUserModal(true);
                      }}
                      className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition-colors"
                    >
                      <Settings size={18} />
                    </button>
                  </div>
                ))}
                <button 
                  onClick={() => {
                    setEditingUser(null);
                    setShowUserModal(true);
                  }}
                  className="w-full py-3 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 font-bold hover:border-emerald-500 hover:text-emerald-500 transition-all flex items-center justify-center gap-2"
                >
                  <Plus size={18} />
                  إضافة مستخدم جديد
                </button>
              </div>
            </div>

            <button 
              onClick={() => {
                const newConfig: SystemConfig = { 
                  ...systemConfig, 
                  isInstalled: true, 
                  installationDate: new Date().toISOString(),
                  isTrialActive: true,
                  trialStartDate: new Date().toISOString()
                };
                setSystemConfig(newConfig);
                localforage.setItem('systemConfig', newConfig);
                setToast({ message: 'تم تنصيب وتفعيل النظام بنجاح (فترة تجريبية)', type: 'success' });
                setTimeout(() => setToast(null), 3000);
                setCurrentView('dashboard');
              }}
              className="w-full bg-emerald-500 text-white py-6 rounded-3xl font-black text-2xl hover:bg-emerald-600 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-emerald-500/30 flex items-center justify-center gap-4"
            >
              <CheckCircle2 size={32} />
              تنصيب وتفعيل النظام الآن
            </button>

            <button 
              onClick={logout}
              className="text-slate-400 font-bold hover:text-rose-500 transition-colors flex items-center gap-2 mx-auto"
            >
              <LogOut size={18} />
              إلغاء وتسجيل الخروج
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // If not installed, show message to non-installer users
  if (!systemConfig.isInstalled) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100" dir="rtl">
        <div className="bg-white p-12 rounded-3xl shadow-xl w-full max-w-lg text-center space-y-6">
          <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={40} className="text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">النظام غير منصب</h1>
          <p className="text-slate-600">يرجى التواصل مع منصب النظام لتهيئة الصيدلية وتفعيل الترخيص لأول مرة.</p>
          <button 
            onClick={() => {
              setIsLoggedIn(false);
              setCurrentUser(null);
              localStorage.removeItem('isLoggedIn');
              localStorage.removeItem('userId');
            }}
            className="w-full bg-slate-100 text-slate-700 py-3 rounded-xl font-bold hover:bg-slate-200 transition-all"
          >
            العودة لتسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  // If expired, show re-activation screen (except for installer)
  if (!isActivated && currentUser?.role !== 'installer') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100" dir="rtl">
        <form onSubmit={handleActivation} className="bg-white p-10 rounded-3xl shadow-2xl w-full max-w-md space-y-6 text-center">
          <div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={40} className="text-rose-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800">انتهت صلاحية النظام</h1>
          <p className="text-slate-600">لقد انتهت فترة التفعيل الخاصة بك. يرجى إدخال رمز التفعيل الجديد الذي حصلت عليه من المنصب.</p>
          
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">رمز التفعيل</label>
            <input
              type="text"
              placeholder="مثال: ACT-XXXXXX"
              value={activationCode}
              onChange={e => setActivationCode(e.target.value)}
              className="w-full border-2 border-slate-100 rounded-2xl py-4 px-4 outline-none focus:ring-2 focus:ring-rose-500 text-center font-mono text-2xl tracking-widest"
              dir="ltr"
            />
          </div>

          <button type="submit" className="w-full bg-rose-600 text-white py-4 rounded-2xl font-black text-xl hover:bg-rose-700 transition-all shadow-xl shadow-rose-600/20">
            تفعيل النظام الآن
          </button>

          <button 
            type="button"
            onClick={logout}
            className="w-full bg-slate-100 text-slate-700 py-3 rounded-xl font-bold hover:bg-slate-200 transition-all"
          >
            تسجيل الخروج
          </button>
        </form>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-slate-50 flex text-slate-900 font-sans">
      {/* Sidebar */}
      <aside 
        className={`${isSidebarOpen ? 'w-64' : 'w-20'} transition-all duration-300 flex flex-col sticky top-0 h-screen z-50 shadow-2xl`}
        style={{ 
          background: `linear-gradient(180deg, ${theme.primaryColor} 0%, ${theme.secondaryColor || theme.primaryColor} 100%)`,
          borderLeft: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <div className="p-4 flex items-center justify-between border-b border-white/10">
          {isSidebarOpen && <span className="font-bold text-xl tracking-tight">صيدليتي الذكية</span>}
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id as View)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                currentView === item.id 
                ? 'bg-white/20 text-white shadow-lg' 
                : 'text-white/70 hover:bg-white/10'
              }`}
            >
              <item.icon size={22} className={currentView === item.id ? 'text-secondary-theme' : ''} />
              {isSidebarOpen && <span className="font-medium">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 p-3 text-emerald-100 hover:bg-emerald-800 rounded-xl transition-all"
          >
            <LogOut size={22} />
            {isSidebarOpen && <span className="font-medium">تسجيل الخروج</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Expiry Alarm Banner */}
        {isActivated && (() => {
          const expiry = new Date(systemConfig.activationExpiry);
          const now = new Date();
          const diffTime = expiry.getTime() - now.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          if (diffDays <= 5 && diffDays > 0) {
            return (
              <div className="bg-rose-600 text-white px-4 py-2 flex items-center justify-center gap-3 animate-pulse z-[60]">
                <AlertTriangle size={20} />
                <span className="font-black text-sm">
                  تنبيه هام: متبقي {diffDays} أيام فقط على انتهاء تفعيل النظام. يرجى التواصل مع المنصب للتجديد.
                </span>
              </div>
            );
          }
          return null;
        })()}

        {/* Header */}
        <header className="bg-white border-b border-slate-200 p-4 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-slate-800">
              {navItems.find(i => i.id === currentView)?.label}
            </h1>
            <div className="hidden md:flex items-center gap-2 text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              <Clock size={14} />
              <span>{new Date().toLocaleDateString('ar-IQ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="بحث سريع..." 
                className="bg-slate-100 border-none rounded-full py-2 pr-10 pl-4 w-64 focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
              />
            </div>
              <div className="flex items-center gap-3">
                <div className="text-left hidden sm:block">
                  <p className="text-sm font-bold leading-none text-slate-800">{currentUser?.name}</p>
                  <p className="text-xs text-slate-500">
                    {currentUser?.role === 'admin' ? 'مدير النظام' : 
                     currentUser?.role === 'pharmacist' ? 'صيدلاني' : 
                     currentUser?.role === 'cashier' ? 'كاشير' : 'منصب النظام'}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary-theme-light border-2 border-primary-theme flex items-center justify-center text-primary-theme-dark font-bold shadow-sm">
                  {currentUser?.name.charAt(0)}
                </div>
              </div>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {currentView === 'installer' && (
                <div className="space-y-6">
                  <div className="bg-rose-50 border border-rose-200 p-8 rounded-2xl shadow-sm text-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full -mr-16 -mt-16" />
                    <ShieldAlert size={64} className="text-rose-500 mx-auto mb-6" />
                    <h2 className="text-3xl font-black text-rose-900 mb-3">لوحة تحكم منصب النظام (السيطرة المركزية)</h2>
                    <p className="text-rose-700 mb-8 max-w-2xl mx-auto text-lg">هذه اللوحة مخصصة فقط لحالات الطوارئ وإصلاح المشاكل. النظام حالياً مثبت ونشط في الصيدلية.</p>
                    
                    <div className="flex flex-col md:flex-row items-center justify-center gap-6 mb-4">
                      <button 
                        onClick={handleEmergencyReset}
                        className="bg-rose-600 text-white px-10 py-5 rounded-2xl font-black hover:bg-rose-700 transition-all shadow-xl shadow-rose-600/20 flex items-center gap-4 text-xl group"
                      >
                        <AlertTriangle size={28} className="group-hover:animate-pulse" />
                        ترسيت النظام بالكامل (طوارئ)
                      </button>
                      
                      <button 
                        onClick={() => {
                          const newConfig = { ...systemConfig, installerLocked: true };
                          setSystemConfig(newConfig);
                          localforage.setItem('systemConfig', newConfig);
                          setIsLoggedIn(false);
                          setCurrentUser(null);
                          localStorage.removeItem('isLoggedIn');
                          localStorage.removeItem('userId');
                          setToast({ message: 'تم تعطيل حساب منصب النظام وتسجيل الخروج', type: 'success' });
                          setTimeout(() => setToast(null), 3000);
                        }}
                        className="bg-slate-900 text-white px-10 py-5 rounded-2xl font-black hover:bg-black transition-all shadow-xl flex items-center gap-4 text-xl"
                      >
                        <LogOut size={28} />
                        تعطيل حساب المنصب (قفل)
                      </button>
                    </div>
                    <p className="text-sm text-rose-500 mt-6 font-black uppercase tracking-widest">تحذير: إجراء الترسيت سيقوم بمسح كافة البيانات وإعادة النظام إلى حالة المصنع.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                      <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-3">
                        <LayoutDashboard className="text-primary-theme" size={24} />
                        إيجاز الاشتراكات وحالة النظام
                      </h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                          <span className="text-slate-500 font-bold">تعطيل الاشتراك:</span>
                          <button 
                            onClick={() => setSystemConfig({...systemConfig, isSubscriptionDisabled: !systemConfig.isSubscriptionDisabled})}
                            className={`px-4 py-2 rounded-full font-bold text-sm ${systemConfig.isSubscriptionDisabled ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-700'}`}
                          >
                            {systemConfig.isSubscriptionDisabled ? 'معطل' : 'مفعل'}
                          </button>
                        </div>
                        <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                          <span className="text-slate-500 font-bold">ترقيم الصيدلية:</span>
                          <span className="font-black text-slate-800">{systemConfig.pharmacyId}</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                          <span className="text-slate-500 font-bold">تاريخ التسجيل:</span>
                          <span className="font-black text-slate-800">{new Date(systemConfig.installationDate).toLocaleDateString('ar-IQ')}</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                          <span className="text-slate-500 font-bold">حالة الصيدلية:</span>
                          <span className={`font-black px-4 py-1 rounded-full text-sm ${
                            systemConfig.pharmacyStatus === 'active' ? 'bg-emerald-100 text-emerald-700' :
                            systemConfig.pharmacyStatus === 'nearing_expiry' ? 'bg-amber-100 text-amber-700' :
                            'bg-rose-100 text-rose-700'
                          }`}>
                            {systemConfig.pharmacyStatus === 'active' ? 'مفعل' : 
                             systemConfig.pharmacyStatus === 'nearing_expiry' ? 'مقارب على الانتهاء' : 
                             systemConfig.pharmacyStatus === 'cancelled' ? 'ملغي' : 'منتهي'}
                          </span>
                        </div>

                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm mt-8">
                          <h3 className="text-xl font-black text-slate-800 mb-6">طلبات تمديد التسجيل</h3>
                          <div className="space-y-4">
                            {systemConfig.extensionRequests.map(req => (
                              <div key={req.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <div>
                                  <p className="font-bold text-slate-800">طلب تمديد بتاريخ {new Date(req.createdAt).toLocaleDateString()}</p>
                                  <p className="text-sm text-slate-500">الحالة: {req.status === 'requested' ? 'مطلوب' : req.status === 'granted' ? 'تم الإعطاء' : 'تم الإهمال'}</p>
                                </div>
                                <div className="flex gap-2">
                                  {req.status === 'requested' && (
                                    <>
                                      <button 
                                        onClick={() => {
                                          const updatedRequests = systemConfig.extensionRequests.map(r => r.id === req.id ? {...r, status: 'granted'} : r);
                                          setSystemConfig({...systemConfig, extensionRequests: updatedRequests});
                                          setToast({ message: 'تم منح التمديد', type: 'success' });
                                        }}
                                        className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-emerald-700"
                                      >
                                        إعطاء
                                      </button>
                                      <button 
                                        onClick={() => {
                                          const updatedRequests = systemConfig.extensionRequests.map(r => r.id === req.id ? {...r, status: 'ignored'} : r);
                                          setSystemConfig({...systemConfig, extensionRequests: updatedRequests});
                                          setToast({ message: 'تم إهمال الطلب', type: 'info' });
                                        }}
                                        className="bg-slate-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-slate-700"
                                      >
                                        إهمال
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                          <span className="text-slate-500 font-bold">تاريخ انتهاء التفعيل:</span>
                          <span className="font-black text-rose-600">{new Date(systemConfig.activationExpiry).toLocaleDateString('ar-IQ')}</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                          <span className="text-slate-500 font-bold">حالة النظام:</span>
                          <span className={`font-black px-4 py-1 rounded-full text-sm ${
                            systemConfig.systemStatus === 'normal' ? 'bg-emerald-100 text-emerald-700' :
                            systemConfig.systemStatus === 'emergency' ? 'bg-rose-100 text-rose-700' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {systemConfig.systemStatus === 'normal' ? 'طبيعي' : 
                             systemConfig.systemStatus === 'emergency' ? 'طوارئ' : 'عطل'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center pt-4 gap-4">
                          <button className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-black hover:bg-emerald-700">تمديد التفعيل</button>
                          <button className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-black hover:bg-blue-700" onClick={() => window.open(`https://www.google.com/maps?q=${systemConfig.location?.lat},${systemConfig.location?.lng}`, '_blank')}>موقع الصيدلية</button>
                          <button className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-black hover:bg-indigo-700" onClick={() => setShowCommunicationModal(true)}>تواصل</button>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                      <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-3">
                        <Key className="text-primary-theme" size={24} />
                        توليد رموز التفعيل عن بعد
                      </h3>
                      <div className="space-y-6">
                        <div>
                          <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">رمز التفعيل الحالي في النظام</label>
                          <div className="flex gap-3">
                            <input 
                              type="text" 
                              value={systemConfig.activationCode}
                              onChange={(e) => {
                                const newConfig = { ...systemConfig, activationCode: e.target.value };
                                setSystemConfig(newConfig);
                                localforage.setItem('systemConfig', newConfig);
                              }}
                              className="flex-1 border-2 border-slate-100 rounded-2xl py-3 px-4 outline-none focus:border-primary-theme font-mono text-xl font-bold tracking-wider"
                            />
                            <button 
                              onClick={() => {
                                const randomCode = 'ACT-' + Math.random().toString(36).substr(2, 6).toUpperCase();
                                const newConfig = { ...systemConfig, activationCode: randomCode };
                                setSystemConfig(newConfig);
                                localforage.setItem('systemConfig', newConfig);
                                setToast({ message: 'تم توليد رمز جديد بنجاح', type: 'success' });
                                setTimeout(() => setToast(null), 3000);
                              }}
                              className="bg-slate-100 text-slate-700 px-6 py-3 rounded-2xl font-black hover:bg-slate-200 transition-all flex items-center gap-2"
                            >
                              <Plus size={20} />
                              توليد
                            </button>
                          </div>
                          <p className="text-xs text-slate-400 mt-4 leading-relaxed font-medium">قم بتزويد هذا الرمز للزبون لتفعيل النظام عن بعد. بمجرد إدخاله في شاشة التفعيل، سيتم تمديد الصلاحية تلقائياً.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Subscription Summary */}
                    <div className="lg:col-span-2 space-y-6">
                      <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
                        <h3 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-3">
                          <FileText className="text-primary-theme" />
                          إيجاز الاشتراكات وحالة النظام
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">حالة التفعيل</p>
                            <div className="flex items-center gap-3">
                              <div className={`w-3 h-3 rounded-full ${isActivated ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                              <span className="text-xl font-black text-slate-700">{isActivated ? 'نشط' : 'منتهي الصلاحية'}</span>
                            </div>
                            <p className="text-sm text-slate-500 mt-2 font-bold">تاريخ الانتهاء: {new Date(systemConfig.activationExpiry).toLocaleDateString('ar-IQ')}</p>
                          </div>
                          
                          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">الموقع الملاحي (GPS)</p>
                            <div className="flex items-center gap-3">
                              <MapPin className={systemConfig.location ? 'text-emerald-500' : 'text-slate-300'} size={24} />
                              <span className="text-xl font-black text-slate-700">{systemConfig.location ? 'متوفر' : 'غير محدد'}</span>
                            </div>
                            {systemConfig.location && (
                              <a 
                                href={`https://www.google.com/maps?q=${systemConfig.location.lat},${systemConfig.location.lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-primary-theme mt-2 font-bold flex items-center gap-1 hover:underline"
                              >
                                <Navigation size={14} />
                                فتح في خرائط جوجل
                              </a>
                            )}
                          </div>

                          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">حالة الطوارئ</p>
                            <div className="flex items-center justify-between">
                              <span className={`text-xl font-black ${systemConfig.emergencyStatus === 'emergency' ? 'text-rose-600' : 'text-emerald-600'}`}>
                                {systemConfig.emergencyStatus === 'emergency' ? 'حالة طوارئ نشطة' : 'الوضع طبيعي'}
                              </span>
                              <button 
                                onClick={() => {
                                  const newStatus = systemConfig.emergencyStatus === 'emergency' ? 'normal' : 'emergency';
                                  const newConfig = { ...systemConfig, emergencyStatus: newStatus };
                                  setSystemConfig(newConfig);
                                  localforage.setItem('systemConfig', newConfig);
                                  setToast({ message: `تم تحويل النظام إلى ${newStatus === 'emergency' ? 'وضع الطوارئ' : 'الوضع الطبيعي'}`, type: 'success' });
                                  setTimeout(() => setToast(null), 3000);
                                }}
                                className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${systemConfig.emergencyStatus === 'emergency' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}
                              >
                                {systemConfig.emergencyStatus === 'emergency' ? 'إيقاف الطوارئ' : 'تفعيل الطوارئ'}
                              </button>
                            </div>
                          </div>

                          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">إحصائيات سريعة</p>
                            <div className="flex justify-between items-center">
                              <div className="text-center">
                                <p className="text-2xl font-black text-slate-800">{users.length}</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase">مستخدم</p>
                              </div>
                              <div className="w-px h-8 bg-slate-200" />
                              <div className="text-center">
                                <p className="text-2xl font-black text-slate-800">{drugs.length}</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase">دواء</p>
                              </div>
                              <div className="w-px h-8 bg-slate-200" />
                              <div className="text-center">
                                <p className="text-2xl font-black text-slate-800">{sales.length}</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase">عملية بيع</p>
                              </div>
                            </div>
                          </div>

                          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 lg:col-span-3">
                            <div className="flex items-center justify-between mb-4">
                              <h4 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                <MessageSquare className="text-blue-500" size={20} />
                                محادثات الدعم الفني (Support Chat)
                              </h4>
                              <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-[10px] font-black uppercase">
                                {systemConfig.supportMessages?.length || 0} رسالة
                              </span>
                            </div>
                            
                            <div className="bg-white border border-slate-200 rounded-2xl h-80 flex flex-col overflow-hidden shadow-inner">
                              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                                {(!systemConfig.supportMessages || systemConfig.supportMessages.length === 0) ? (
                                  <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                                    <MessageSquare size={48} />
                                    <p className="font-bold text-sm">لا توجد رسائل حالياً</p>
                                  </div>
                                ) : (
                                  systemConfig.supportMessages.map(msg => (
                                    <div key={msg.id} className={`flex ${msg.sender === 'developer' ? 'justify-start' : 'justify-end'}`}>
                                      <div className={`max-w-[80%] p-3 rounded-2xl text-xs font-bold shadow-sm ${
                                        msg.sender === 'developer' 
                                        ? 'bg-slate-800 text-white rounded-tr-none' 
                                        : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none'
                                      }`}>
                                        <div className="flex items-center gap-2 mb-1">
                                          <span className="opacity-50 text-[8px]">{msg.sender === 'developer' ? 'أنت (المنصب)' : 'الصيدلية'}</span>
                                        </div>
                                        {msg.text}
                                        <p className="text-[8px] mt-1 opacity-50">
                                          {new Date(msg.timestamp).toLocaleTimeString('ar-IQ')}
                                        </p>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                              
                              <div className="p-3 border-t border-slate-100 bg-white">
                                <div className="flex gap-2">
                                  <input 
                                    type="text"
                                    placeholder="اكتب ردك كمنصب نظام..."
                                    className="flex-1 bg-slate-100 border-none rounded-xl py-2 px-4 outline-none focus:ring-2 focus:ring-slate-800 font-bold text-xs"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                                        const text = (e.target as HTMLInputElement).value;
                                        const newMessage = {
                                          id: `dev-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                                          sender: 'developer' as const,
                                          text: text,
                                          timestamp: new Date().toISOString()
                                        };
                                        const newConfig = {
                                          ...systemConfig,
                                          supportMessages: [...(systemConfig.supportMessages || []), newMessage]
                                        };
                                        setSystemConfig(newConfig);
                                        localforage.setItem('systemConfig', newConfig);
                                        (e.target as HTMLInputElement).value = '';
                                      }
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
                        <h3 className="text-xl font-black text-slate-800 mb-6">تغيير رمز منصب النظام</h3>
                        <div className="flex items-end gap-6 max-w-xl">
                          <div className="flex-1">
                            <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">الرمز السري الجديد</label>
                            <input 
                              type="password" 
                              id="newInstallerPassword"
                              className="w-full border-2 border-slate-100 rounded-2xl py-3 px-4 outline-none focus:border-primary-theme font-bold"
                              placeholder="أدخل الرمز الجديد..."
                            />
                          </div>
                          <button 
                            onClick={() => {
                              const input = document.getElementById('newInstallerPassword') as HTMLInputElement;
                              if (input && input.value.trim().length > 0) {
                                setUsers(users.map(u => u.role === 'installer' ? { ...u, password: input.value } : u));
                                setToast({ message: 'تم تغيير رمز منصب النظام بنجاح', type: 'success' });
                                setTimeout(() => setToast(null), 3000);
                                input.value = '';
                              }
                            }}
                            className="bg-primary-theme text-white px-8 py-3 rounded-2xl font-black hover:bg-primary-theme-dark transition-all shadow-lg shadow-primary-theme/20"
                          >
                            حفظ الرمز
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'dashboard' && (
                <div className="space-y-6">
                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="المبيعات اليومية" value={formatPrice(stats.dailySales)} icon={TrendingUp} color="primary" trend="+12%" />
                    <StatCard title="المصروفات اليومية" value={formatPrice(stats.dailyExpenses)} icon={ArrowDownLeft} color="rose" trend="-5%" />
                    <StatCard title="صافي الدخل" value={formatPrice(stats.netIncome)} icon={DollarSign} color="secondary" />
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
                          <Wallet size={20} />
                        </div>
                        {currentUser?.role === 'admin' && (
                          <button 
                            onClick={() => {
                              setNewBoxBalance(systemConfig.cashBalance);
                              setShowBoxBalanceModal(true);
                            }}
                            className="text-xs font-bold text-emerald-600 hover:underline"
                          >
                            تعديل
                          </button>
                        )}
                      </div>
                      <div>
                        <p className="text-slate-500 text-sm font-bold">رصيد الصندوق الحالي</p>
                        <h4 className="text-2xl font-bold text-slate-800">{formatPrice(systemConfig.cashBalance)}</h4>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-slate-500 text-sm font-bold">ديون العملاء (لنا)</p>
                        <h4 className="text-2xl font-bold text-primary-theme-dark">+{formatPrice(stats.totalCustomerDebt)}</h4>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-400">النسبة من المبيعات</p>
                        <p className="font-bold text-primary-theme">{Math.round((stats.totalCustomerDebt / (sales.reduce((acc, s) => acc + s.total, 0) || 1)) * 100)}%</p>
                      </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-slate-500 text-sm font-bold">ديون الموردين (علينا)</p>
                        <h4 className="text-2xl font-bold text-rose-600">-{formatPrice(stats.totalSupplierDebt)}</h4>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-400">النسبة من المشتريات</p>
                        <p className="font-bold text-rose-500">{Math.round((stats.totalSupplierDebt / (transactions.filter(t => t.type === 'purchase_debt' || t.category === 'مشتريات').reduce((acc, t) => acc + t.amount, 0) || 1)) * 100)}%</p>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions for Debts */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button 
                      onClick={() => setShowSupplierDebtRepaymentModal(true)}
                      className="bg-rose-50 border border-rose-100 p-6 rounded-2xl flex items-center justify-between hover:bg-rose-100 transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-rose-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-rose-500/20 group-hover:scale-110 transition-transform">
                          <ArrowUpRight size={24} />
                        </div>
                        <div className="text-right">
                          <h4 className="font-bold text-slate-800">تسديد ديون الموردين</h4>
                          <p className="text-xs text-slate-500">إجراء حركة سحب من الرصيد</p>
                        </div>
                      </div>
                      <ChevronLeft className="text-rose-400" />
                    </button>

                    <button 
                      onClick={() => setShowPatientDebtRepaymentModal(true)}
                      className="bg-emerald-50 border border-emerald-100 p-6 rounded-2xl flex items-center justify-between hover:bg-emerald-100 transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform">
                          <ArrowDownLeft size={24} />
                        </div>
                        <div className="text-right">
                          <h4 className="font-bold text-slate-800">تسديد ديون المرضى</h4>
                          <p className="text-xs text-slate-500">إجراء حركة إيداع في الرصيد</p>
                        </div>
                      </div>
                      <ChevronLeft className="text-emerald-400" />
                    </button>
                  </div>

                  {/* Alerts Section */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="font-bold text-lg flex items-center gap-2">
                            <AlertTriangle className="text-amber-500" />
                            تنبيهات النواقص والصلاحية
                          </h3>
                          <button className="text-primary-theme-dark text-sm font-medium hover:underline">عرض الكل</button>
                        </div>
                        <div className="space-y-4">
                          {batches.filter(b => new Date(b.expiryDate) < new Date()).map((b, idx) => (
                            <div key={`expiry-${b.id}-${idx}`}>
                              <AlertItem 
                                type="expiry" 
                                title={drugs.find(d => d.id === b.drugId)?.commercialName || ''} 
                                detail={`منتهي الصلاحية بتاريخ ${b.expiryDate}`} 
                              />
                            </div>
                          ))}
                          {drugs.filter(d => batches.filter(b => b.drugId === d.id).reduce((acc, b) => acc + b.quantityBoxes, 0) < d.minStockLevel).map((d, idx) => (
                            <div key={`stock-${d.id}-${idx}`}>
                              <AlertItem 
                                type="stock" 
                                title={d.commercialName} 
                                detail={`الكمية المتبقية: ${batches.filter(b => b.drugId === d.id).reduce((acc, b) => acc + b.quantityBoxes, 0)} علبة`} 
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-6">آخر العمليات</h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-right">
                            <thead>
                              <tr className="text-slate-400 border-b border-slate-100">
                                <th className="pb-3 font-medium">رقم العملية</th>
                                <th className="pb-3 font-medium">التاريخ</th>
                                <th className="pb-3 font-medium">المبلغ</th>
                                <th className="pb-3 font-medium">الحالة</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                              {sales.slice(-5).reverse().map((sale, idx) => (
                                <tr key={`sale-${sale.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                                  <td className="py-3 font-mono">#{sale.id}</td>
                                  <td className="py-3">{new Date(sale.date).toLocaleTimeString('ar-IQ')}</td>
                                  <td className="py-3 font-bold">{formatPrice(sale.total)}</td>
                                  <td className="py-3">
                                    <span className={`px-2 py-1 rounded-full text-xs ${sale.paymentMethod === 'cash' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                      {sale.paymentMethod === 'cash' ? 'نقدي' : 'دين'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="bg-primary-theme text-white p-6 rounded-2xl shadow-lg relative overflow-hidden" style={{ filter: 'brightness(0.8)' }}>
                        <div className="relative z-10">
                          <p className="text-white/70 text-sm mb-1">صافي الربح التقديري (اليوم)</p>
                          <h2 className="text-3xl font-bold">{formatPrice(stats.dailySales * 0.25)}</h2>
                          <div className="mt-4 flex items-center gap-2 text-white/70 text-sm">
                            <TrendingUp size={16} />
                            <span>زيادة بنسبة 8% عن الأمس</span>
                          </div>
                        </div>
                        <TrendingUp className="absolute -bottom-4 -right-4 text-white/10" size={120} />
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-4">توزيع المخزون</h3>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>متوفر</span>
                              <span className="font-bold">75%</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 w-3/4"></div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>قريب الانتهاء</span>
                              <span className="font-bold">15%</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-amber-500 w-[15%]"></div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>نواقص</span>
                              <span className="font-bold">10%</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-rose-500 w-[10%]"></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'pos' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-120px)]">
                  {/* Search & Selection */}
                  <div className="lg:col-span-2 flex flex-col gap-4">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                      <div className="relative flex-1">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                        <input 
                          type="text" 
                          placeholder="ابحث عن دواء (اسم علمي، تجاري، باركود)..." 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-emerald-500 outline-none"
                          value={posSearch}
                          onChange={(e) => setPosSearch(e.target.value)}
                        />
                      </div>
                      <button 
                        onClick={() => {
                          const input = document.querySelector('input[placeholder*="ابحث عن دواء"]') as HTMLInputElement;
                          if (input) input.focus();
                        }}
                        className="bg-slate-100 p-3 rounded-xl hover:bg-slate-200 transition-colors"
                      >
                        <Barcode size={24} className="text-slate-600" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 content-start">
                      {drugs.filter(d => 
                        d.commercialName.toLowerCase().includes(posSearch.toLowerCase()) || 
                        d.scientificName.toLowerCase().includes(posSearch.toLowerCase()) ||
                        d.barcode.includes(posSearch)
                      ).map((drug, idx) => {
                        const drugBatches = batches.filter(b => b.drugId === drug.id && b.quantityStrips > 0);
                        const totalStock = drugBatches.reduce((acc, b) => acc + b.quantityBoxes, 0);
                        
                        return (
                          <div key={`pos-drug-${drug.id}-${idx}`} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="font-bold text-slate-800">{drug.commercialName}</h4>
                                <p className="text-xs text-slate-500">{drug.scientificName}</p>
                              </div>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full ${totalStock > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                {totalStock > 0 ? 'متوفر' : 'غير متوفر'}
                              </span>
                            </div>
                            
                            <div className="flex items-center justify-between mt-4">
                              <div className="text-sm font-bold text-primary-theme-dark">
                                {formatPrice(Math.round((drugBatches[0]?.sellPrice || 0) / (drugBatches[0]?.stripsPerBox || 1)))} / شريط
                              </div>
                              <div className="flex gap-1">
                                <button 
                                  disabled={totalStock === 0}
                                  onClick={() => addToCart(drug, drugBatches[0], 'strip')}
                                  className="bg-emerald-500 text-white p-2 rounded-lg hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs font-bold"
                                  title="إضافة شريط"
                                >
                                  شريط
                                </button>
                                <button 
                                  disabled={totalStock < (drugBatches[0]?.stripsPerBox || 1)}
                                  onClick={() => addToCart(drug, drugBatches[0], 'box')}
                                  className="bg-blue-500 text-white p-2 rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs font-bold"
                                  title="إضافة علبة"
                                >
                                  علبة
                                </button>
                              </div>
                            </div>
                            
                            {totalStock === 0 && (
                              <div className="mt-3 pt-3 border-t border-slate-100">
                                <p className="text-[10px] text-slate-400 mb-1">البدائل المقترحة:</p>
                                <div className="flex gap-1 flex-wrap">
                                  <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full cursor-pointer hover:bg-slate-200">باراسيتول</span>
                                  <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full cursor-pointer hover:bg-slate-200">أدول</span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cart / Checkout */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-lg flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                      <h3 className="font-bold flex items-center gap-2">
                        <ShoppingCart size={20} className="text-primary-theme" />
                        قائمة البيع
                      </h3>
                      <button onClick={() => { setCart([]); setPatientName(''); }} className="text-slate-400 hover:text-rose-500 transition-colors">
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="px-4 py-3 border-b border-slate-50">
                      <div className="relative">
                        <UserIcon className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                          type="text" 
                          placeholder="اسم المريض (اختياري)..." 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-9 pl-4 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                          value={patientName}
                          onChange={(e) => setPatientName(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      {cart.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                          <ShoppingCart size={48} strokeWidth={1} />
                          <p>القائمة فارغة</p>
                        </div>
                      ) : (
                        cart.map((item, idx) => {
                          const drug = drugs.find(d => d.id === item.drugId);
                          return (
                            <div key={`${item.batchId}-${item.unit}-${idx}`} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl">
                              <div className="flex-1">
                                <h5 className="text-sm font-bold">{drug?.commercialName}</h5>
                                <p className="text-[10px] text-slate-500">
                                  {item.unit === 'box' ? 'علبة' : 'شريط'} × {item.quantity}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-bold text-primary-theme-dark">{formatPrice(item.price * item.quantity)}</p>
                                <button 
                                  onClick={() => removeFromCart(item.batchId, item.unit)}
                                  className="text-rose-400 hover:text-rose-600"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 space-y-1">
                            <label className="text-[10px] font-bold text-slate-500">خصم نسبة (%)</label>
                            <input 
                              type="number" 
                              disabled={discountType === 'amount'}
                              value={discountType === 'percent' ? discountValue : ''}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                if (val > 0) {
                                  setDiscountType('percent');
                                  setDiscountValue(val);
                                } else {
                                  setDiscountType(null);
                                  setDiscountValue(0);
                                }
                              }}
                              className="w-full bg-white border border-slate-200 rounded-lg py-1 px-2 text-sm outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-400"
                              placeholder="0%"
                            />
                          </div>
                          <div className="flex-1 space-y-1">
                            <label className="text-[10px] font-bold text-slate-500">خصم مبلغ (د.ع)</label>
                            <input 
                              type="number" 
                              disabled={discountType === 'percent'}
                              value={discountType === 'amount' ? discountValue : ''}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                if (val > 0) {
                                  setDiscountType('amount');
                                  setDiscountValue(val);
                                } else {
                                  setDiscountType(null);
                                  setDiscountValue(0);
                                }
                              }}
                              className="w-full bg-white border border-slate-200 rounded-lg py-1 px-2 text-sm outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-400"
                              placeholder="0 د.ع"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <label className="flex items-center gap-2 cursor-pointer group">
                            <input 
                              type="checkbox" 
                              checked={shouldPrint}
                              onChange={(e) => setShouldPrint(e.target.checked)}
                              className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <span className="text-xs font-bold text-slate-600 group-hover:text-emerald-600 transition-colors">تفعيل الطباعة</span>
                          </label>

                          {shouldPrint && (
                            <div className="flex bg-slate-100 p-1 rounded-lg gap-1">
                              <button 
                                onClick={() => setPrintType('invoice')}
                                className={`flex-1 py-1 text-[10px] font-bold rounded-md transition-all ${printType === 'invoice' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                فاتورة بيع
                              </button>
                              <button 
                                onClick={() => setPrintType('prescription')}
                                className={`flex-1 py-1 text-[10px] font-bold rounded-md transition-all ${printType === 'prescription' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                وصفة طبية
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-200">
                          <div className="flex justify-between text-slate-500 text-sm">
                            <span>المجموع</span>
                            <span>{formatPrice(cart.reduce((acc, item) => acc + (item.price * item.quantity), 0))}</span>
                          </div>
                          {discountValue > 0 && (
                            <div className="flex justify-between text-rose-500 text-sm">
                              <span>الخصم</span>
                              <span>- {
                                formatPrice(discountType === 'percent' 
                                  ? (cart.reduce((acc, item) => acc + (item.price * item.quantity), 0) * discountValue / 100)
                                  : discountValue
                                )
                              }</span>
                            </div>
                          )}
                          <div className="flex justify-between text-xl font-bold text-slate-800 pt-1">
                            <span>الإجمالي</span>
                            <span>{
                              formatPrice(Math.max(0, 
                                cart.reduce((acc, item) => acc + (item.price * item.quantity), 0) - 
                                (discountType === 'percent' 
                                  ? (cart.reduce((acc, item) => acc + (item.price * item.quantity), 0) * discountValue / 100)
                                  : discountValue
                                )
                              ))
                            }</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => completeSale('cash')}
                          className="bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                        >
                          دفع نقدي
                        </button>
                        <button 
                          onClick={() => completeSale('debt')}
                          className="bg-amber-500 text-white py-3 rounded-xl font-bold hover:bg-amber-600 transition-all shadow-lg shadow-amber-500/20"
                        >
                          تسجيل دين
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'drugs' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input 
                        type="text" 
                        placeholder="بحث في الأدوية..." 
                        className="w-full bg-white border border-slate-200 rounded-xl py-2 pr-10 pl-4 focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          const headers = ['الاسم التجاري', 'الاسم العلمي', 'الفئة', 'الكمية الكلية', 'آخر سعر بيع'];
                          const rows = drugs.map(drug => {
                            const drugBatches = batches.filter(b => b.drugId === drug.id);
                            const totalBoxes = drugBatches.reduce((acc, b) => acc + b.quantityBoxes, 0);
                            const lastPrice = drugBatches[drugBatches.length - 1]?.sellPrice || 0;
                            return [drug.commercialName, drug.scientificName, drug.category, totalBoxes + ' علبة', formatPrice(lastPrice)];
                          });
                          handlePrintList('قائمة الأدوية المسجلة', headers, rows);
                        }}
                        className="bg-white border border-slate-200 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
                      >
                        <Printer size={20} className="text-primary-theme" />
                        طباعة القائمة
                      </button>
                      <button 
                        onClick={() => setShowAddDrugModal(true)}
                        className="bg-primary-theme text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-primary-theme-dark transition-all shadow-lg shadow-primary-theme/20"
                      >
                        <Plus size={20} />
                        إضافة دواء جديد
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <table className="w-full text-right">
                      <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                          <th className="p-4 font-bold text-slate-600">الاسم التجاري</th>
                          <th className="p-4 font-bold text-slate-600">الاسم العلمي</th>
                          <th className="p-4 font-bold text-slate-600">الفئة</th>
                          <th className="p-4 font-bold text-slate-600">الكمية الكلية</th>
                          <th className="p-4 font-bold text-slate-600">آخر سعر بيع</th>
                          <th className="p-4 font-bold text-slate-600">الحالة</th>
                          <th className="p-4 font-bold text-slate-600">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {drugs.map((drug, idx) => {
                          const drugBatches = batches.filter(b => b.drugId === drug.id);
                          const totalBoxes = drugBatches.reduce((acc, b) => acc + b.quantityBoxes, 0);
                          const totalStrips = drugBatches.reduce((acc, b) => acc + b.quantityStrips, 0);
                          const lastPrice = drugBatches[drugBatches.length - 1]?.sellPrice || 0;
                          
                          return (
                            <tr key={`drug-${drug.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                              <td className="p-4 font-bold">{drug.commercialName}</td>
                              <td className="p-4 text-slate-500">{drug.scientificName}</td>
                              <td className="p-4">
                                <span className="bg-slate-100 px-2 py-1 rounded-lg text-xs">{drug.category}</span>
                              </td>
                              <td className="p-4">
                                <div className="text-sm">
                                  <span className="font-bold">{totalBoxes}</span> علبة
                                  <span className="text-slate-400 mx-1">/</span>
                                  <span className="font-bold">{totalStrips}</span> شريط
                                </div>
                              </td>
                              <td className="p-4 font-bold text-primary-theme-dark">{formatPrice(lastPrice)}</td>
                              <td className="p-4">
                                <span className={`px-2 py-1 rounded-full text-xs ${totalBoxes > drug.minStockLevel ? 'bg-emerald-100 text-emerald-700' : totalBoxes > 0 ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}`}>
                                  {totalBoxes > drug.minStockLevel ? 'متوفر' : totalBoxes > 0 ? 'ناقص' : 'منتهي'}
                                </span>
                              </td>
                              <td className="p-4">
                                <div className="flex gap-2">
                                  <button 
                                    onClick={() => {
                                      setEditingDrug(drug);
                                      setShowEditDrugModal(true);
                                    }}
                                    className="p-2 text-slate-400 hover:text-primary-theme hover:bg-primary-theme-light rounded-lg transition-all"
                                    title="تعديل العلاج"
                                  >
                                    <Settings size={18} />
                                  </button>
                                  <button 
                                    onClick={() => {
                                      setPurchaseForm({ ...purchaseForm, drugId: drug.id });
                                      setCurrentView('purchases');
                                    }}
                                    className="p-2 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition-all"
                                    title="إضافة وجبة"
                                  >
                                    <Plus size={18} />
                                  </button>
                                  <button 
                                    onClick={() => setConfirmDelete(drug.id)}
                                    className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                    title="حذف العلاج"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {currentView === 'shortages' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm print:hidden">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      <AlertTriangle className="text-amber-500" />
                      قائمة النواقص
                    </h2>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        placeholder="بحث بالاسم أو الباركود..."
                        value={shortageSearch}
                        onChange={e => setShortageSearch(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none"
                      />
                      <button 
                        onClick={handlePrintShortages} 
                        className="bg-primary-theme text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-primary-theme-dark transition-all shadow-lg shadow-primary-theme/20"
                      >
                        <Printer size={20} />
                        طباعة
                      </button>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold mb-4">إضافة نقص يدوي</h3>
                    <div className="flex gap-2">
                      <input type="text" placeholder="اسم الدواء" value={newManualShortage.name} onChange={e => setNewManualShortage({...newManualShortage, name: e.target.value})} className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3" />
                      <input type="text" placeholder="الباركود" value={newManualShortage.barcode} onChange={e => setNewManualShortage({...newManualShortage, barcode: e.target.value})} className="w-32 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3" />
                      <input type="number" placeholder="الكمية" value={newManualShortage.quantity} onChange={e => setNewManualShortage({...newManualShortage, quantity: parseInt(e.target.value) || 0})} className="w-20 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3" />
                      <button 
                        onClick={() => {
                          if (!newManualShortage.name) return;
                          setManualShortages([...manualShortages, {...newManualShortage, id: Math.random().toString(36).substr(2, 9), createdAt: new Date().toISOString()}]);
                          setNewManualShortage({ name: '', barcode: '', quantity: 0 });
                          setToast({ message: 'تمت إضافة النقص', type: 'success' });
                        }}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold"
                      >
                        إضافة
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none">
                    <div className="hidden print:block text-center p-8 border-b-2 border-slate-800 mb-6">
                      <h1 className="text-3xl font-bold mb-2">صيدليتي الذكية</h1>
                      <h2 className="text-xl text-slate-600">تقرير النواقص - {new Date().toLocaleDateString('ar-IQ')}</h2>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full text-right border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-100 print:bg-white print:border-b-2 print:border-slate-800">
                          <tr>
                            <th className="p-4 font-bold text-slate-600 print:text-black w-16">#</th>
                            <th className="p-4 font-bold text-slate-600 print:text-black">الاسم</th>
                            <th className="p-4 font-bold text-slate-600 print:text-black">الباركود</th>
                            <th className="p-4 font-bold text-slate-600 print:text-black">الكمية</th>
                            <th className="p-4 font-bold text-slate-600 print:text-black">النوع</th>
                            <th className="p-4 font-bold text-slate-600 print:text-black">إجراء</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 print:divide-slate-800">
                          {[
                            ...drugs
                              .filter(d => {
                                const totalBoxes = batches.filter(b => b.drugId === d.id).reduce((acc, b) => acc + b.quantityBoxes, 0);
                                return totalBoxes < d.minStockLevel && 
                                       (d.commercialName.includes(shortageSearch) || d.scientificName.includes(shortageSearch) || d.barcode.includes(shortageSearch));
                              })
                              .map(d => ({ id: d.id, name: d.commercialName, barcode: d.barcode, quantity: batches.filter(b => b.drugId === d.id).reduce((acc, b) => acc + b.quantityBoxes, 0), type: 'تلقائي' })),
                            ...manualShortages
                              .filter(m => m.name.includes(shortageSearch) || m.barcode.includes(shortageSearch))
                              .map(m => ({ id: m.id, name: m.name, barcode: m.barcode, quantity: m.quantity, type: 'يدوي' }))
                          ].map((item, index) => (
                            <tr key={`${item.type}-${item.id}`} className="hover:bg-slate-50 transition-colors print:hover:bg-transparent">
                              <td className="p-4 font-mono text-slate-400 print:text-black">{index + 1}</td>
                              <td className="p-4 font-bold text-emerald-700 print:text-black">{item.name}</td>
                              <td className="p-4 font-mono text-slate-600 print:text-black">{item.barcode}</td>
                              <td className="p-4 font-bold text-rose-600 print:text-black">{item.quantity}</td>
                              <td className="p-4 font-bold text-slate-500 print:text-black">{item.type}</td>
                              <td className="p-4">
                                {item.type === 'يدوي' && (
                                  <button onClick={() => setManualShortages(manualShortages.filter(m => m.id !== item.id))} className="text-rose-600 hover:text-rose-800">
                                    <Trash2 size={18} />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    {drugs.filter(d => batches.filter(b => b.drugId === d.id).reduce((acc, b) => acc + b.quantityBoxes, 0) < d.minStockLevel).length === 0 && (
                      <div className="p-12 text-center text-slate-400">
                        <CheckCircle2 size={48} className="mx-auto mb-4 text-primary-theme opacity-20" />
                        <p className="text-lg font-medium">لا توجد نواقص حالياً. المخزون مكتمل!</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentView === 'purchases' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">إدارة المشتريات والموردين</h2>
                    <div className="flex gap-2">
                      <button 
                        onClick={handlePrintPurchases}
                        className="bg-white border border-slate-200 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
                      >
                        <Printer size={20} className="text-primary-theme" />
                        طباعة المشتريات
                      </button>
                      <button 
                        onClick={() => setShowAddDrugModal(true)}
                        className="bg-primary-theme text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-primary-theme-dark transition-all shadow-lg shadow-primary-theme/20"
                      >
                        <Plus size={20} />
                        إضافة علاج جديد
                      </button>
                      <button 
                        onClick={() => {
                          const select = document.getElementById('drug-select');
                          if (select) select.focus();
                        }}
                        className="bg-white border border-slate-200 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
                      >
                        <Truck size={20} className="text-primary-theme" />
                        إضافة كمية لدواء موجود
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Entry Form */}
                    <div className="lg:col-span-1 space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-6 border-b pb-2">إدخال وجبة جديدة</h3>
                        <form onSubmit={handleAddBatch} className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-600">المورد</label>
                            <select 
                              value={purchaseForm.supplierId}
                              onChange={e => setPurchaseForm({...purchaseForm, supplierId: e.target.value})}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                              <option value="">اختر مورد...</option>
                              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                              <option value="new">+ مورد جديد</option>
                            </select>
                            {purchaseForm.supplierId === 'new' && (
                              <input 
                                type="text" 
                                value={purchaseForm.newSupplierName}
                                onChange={e => setPurchaseForm({...purchaseForm, newSupplierName: e.target.value})}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                                placeholder="اسم المورد الجديد"
                              />
                            )}
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-600">الدواء</label>
                            <select 
                              id="drug-select"
                              value={purchaseForm.drugId}
                              onChange={e => {
                                const drugId = e.target.value;
                                const drugBatches = batches.filter(b => b.drugId === drugId).sort((a, b) => new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime());
                                const latestBatch = drugBatches[0];
                                setPurchaseForm({
                                  ...purchaseForm, 
                                  drugId,
                                  productionDate: latestBatch ? latestBatch.productionDate : purchaseForm.productionDate,
                                  expiryDate: latestBatch ? latestBatch.expiryDate : purchaseForm.expiryDate,
                                  purchasePrice: latestBatch ? latestBatch.purchasePrice : purchaseForm.purchasePrice,
                                  sellPrice: latestBatch ? latestBatch.sellPrice : purchaseForm.sellPrice
                                });
                              }}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                              <option value="">اختر دواء...</option>
                              {drugs.map(d => <option key={d.id} value={d.id}>{d.commercialName} ({d.scientificName})</option>)}
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-600">سعر الشراء (علبة)</label>
                              <input 
                                type="number" 
                                value={purchaseForm.purchasePrice || ''}
                                onChange={e => setPurchaseForm({...purchaseForm, purchasePrice: Number(e.target.value)})}
                                onBlur={e => handlePriceBlur(Number(e.target.value), val => setPurchaseForm({...purchaseForm, purchasePrice: val}))}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                                placeholder="0" 
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-600">سعر البيع (علبة)</label>
                              <input 
                                type="number" 
                                value={purchaseForm.sellPrice || ''}
                                onChange={e => setPurchaseForm({...purchaseForm, sellPrice: Number(e.target.value)})}
                                onBlur={e => handlePriceBlur(Number(e.target.value), val => setPurchaseForm({...purchaseForm, sellPrice: val}))}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                                placeholder="0" 
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-600">عدد الباكيتات</label>
                              <input 
                                type="number" 
                                value={purchaseForm.quantityBoxes || ''}
                                onChange={e => setPurchaseForm({...purchaseForm, quantityBoxes: Number(e.target.value)})}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                                placeholder="0" 
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-600">عدد الأشرطة المشتراة فرادى</label>
                              <input 
                                type="number" 
                                value={purchaseForm.quantityStrips || ''}
                                onChange={e => setPurchaseForm({...purchaseForm, quantityStrips: Number(e.target.value)})}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                                placeholder="0" 
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-600">تاريخ الإنتاج</label>
                              <input 
                                type="date" 
                                value={purchaseForm.productionDate}
                                onChange={e => setPurchaseForm({...purchaseForm, productionDate: e.target.value})}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-600">تاريخ الانتهاء</label>
                              <input 
                                type="date" 
                                value={purchaseForm.expiryDate}
                                onChange={e => setPurchaseForm({...purchaseForm, expiryDate: e.target.value})}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-600">رقم الوجبة (Batch)</label>
                              <input 
                                type="text" 
                                value={purchaseForm.batchNumber}
                                onChange={e => setPurchaseForm({...purchaseForm, batchNumber: e.target.value})}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                                placeholder="BN-XXXX" 
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-600">طريقة الدفع</label>
                              <select 
                                value={purchaseForm.paymentMethod}
                                onChange={e => setPurchaseForm({...purchaseForm, paymentMethod: e.target.value as 'cash' | 'debt'})}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                              >
                                <option value="cash">نقداً</option>
                                <option value="debt">آجل (دين)</option>
                              </select>
                            </div>
                          </div>

                          <button type="submit" className="w-full bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all mt-4">
                            حفظ وإضافة للمخزون
                          </button>
                        </form>
                      </div>
                    </div>

                    {/* Recent Purchases List */}
                    <div className="lg:col-span-2 space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-6">آخر المشتريات</h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-right">
                            <thead>
                              <tr className="text-slate-400 border-b border-slate-100">
                                <th className="pb-3 font-medium">الدواء</th>
                                <th className="pb-3 font-medium">المورد</th>
                                <th className="pb-3 font-medium">الكمية</th>
                                <th className="pb-3 font-medium">التاريخ</th>
                                <th className="pb-3 font-medium">الإجمالي</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                              {batches.slice(-5).reverse().map((batch, idx) => (
                                <tr key={`batch-${batch.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                                  <td className="py-3 font-bold">{drugs.find(d => d.id === batch.drugId)?.commercialName}</td>
                                  <td className="py-3">{MOCK_SUPPLIERS.find(s => s.id === batch.supplierId)?.name}</td>
                                  <td className="py-3">{batch.quantityBoxes} علبة</td>
                                  <td className="py-3 text-sm">{batch.receivedDate}</td>
                                  <td className="py-3 font-bold text-emerald-600">{formatPrice(batch.purchasePrice * batch.quantityBoxes)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                          <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                            <Truck size={24} />
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">إجمالي ديون الموردين</p>
                            <p className="text-lg font-bold">{formatPrice(stats.totalSupplierDebt)}</p>
                          </div>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                          <div className="p-3 bg-primary-theme-light text-primary-theme-dark rounded-xl">
                            <Package size={24} />
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">عدد الموردين النشطين</p>
                            <p className="text-lg font-bold">{suppliers.length} مورد</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'inventory' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h2 className="text-2xl font-bold">إدارة المخزون (Batches)</h2>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handlePrintInventory(inventoryFilter)}
                        className="bg-white border border-slate-200 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
                      >
                        <FileText size={20} className="text-primary-theme" />
                        طباعة الكشف
                      </button>
                      <button 
                        onClick={() => setShowQuickStockModal(true)}
                        className="bg-primary-theme text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-primary-theme-dark transition-all shadow-lg shadow-primary-theme/20"
                      >
                        <Barcode size={20} />
                        إضافة سريعة (باركود)
                      </button>
                      <div className="relative">
                        <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <select 
                          value={inventoryFilter}
                          onChange={(e) => setInventoryFilter(e.target.value as any)}
                          className="bg-white border border-slate-200 rounded-xl py-2 pr-10 pl-4 outline-none focus:ring-2 focus:ring-emerald-500 appearance-none shadow-sm"
                        >
                          <option value="all">كل الدفعات</option>
                          <option value="nearExpiry">قريب الانتهاء</option>
                          <option value="expired">منتهي الصلاحية</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <table className="w-full text-right">
                      <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                          <th className="p-4 font-bold text-slate-600">الدواء</th>
                          <th className="p-4 font-bold text-slate-600">رقم الوجبة</th>
                          <th className="p-4 font-bold text-slate-600">الكمية</th>
                          <th className="p-4 font-bold text-slate-600">تاريخ الانتهاء</th>
                          <th className="p-4 font-bold text-slate-600">سعر الشراء</th>
                          <th className="p-4 font-bold text-slate-600">سعر البيع</th>
                          <th className="p-4 font-bold text-slate-600">الحالة</th>
                          <th className="p-4 font-bold text-slate-600 text-center">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {batches.filter(batch => {
                          if (inventoryFilter === 'expired') return new Date(batch.expiryDate) < new Date();
                          if (inventoryFilter === 'nearExpiry') {
                            const expiry = new Date(batch.expiryDate);
                            const threeMonths = new Date();
                            threeMonths.setMonth(threeMonths.getMonth() + 3);
                            return expiry > new Date() && expiry < threeMonths;
                          }
                          return true;
                        }).map(batch => {
                          const drug = drugs.find(d => d.id === batch.drugId);
                          const isExpired = new Date(batch.expiryDate) < new Date();
                          const isNearExpiry = !isExpired && new Date(batch.expiryDate) < new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
                          
                          return (
                            <tr key={batch.id} className="hover:bg-slate-50 transition-colors">
                              <td className="p-4">
                                <div className="font-bold">{drug?.commercialName}</div>
                                <div className="text-xs text-slate-400">{drug?.scientificName}</div>
                              </td>
                              <td className="p-4 font-mono text-sm">{batch.batchNumber}</td>
                              <td className="p-4">
                                <div className="text-sm">
                                  <span className="font-bold">{batch.quantityBoxes}</span> علبة
                                  <span className="text-slate-400 mx-1">/</span>
                                  <span className="font-bold">{batch.quantityStrips}</span> شريط
                                </div>
                              </td>
                              <td className="p-4">
                                <span className={isExpired ? 'text-rose-600 font-bold' : isNearExpiry ? 'text-amber-600 font-bold' : ''}>
                                  {batch.expiryDate}
                                </span>
                              </td>
                              <td className="p-4">{formatPrice(batch.purchasePrice)}</td>
                              <td className="p-4 font-bold text-emerald-600">
                                <div>{formatPrice(batch.sellPrice)}</div>
                                <div className="text-xs text-slate-400 font-normal">شريط: {formatPrice(batch.sellPrice / (drug?.stripsPerBox || 1))}</div>
                              </td>
                              <td className="p-4">
                                <span className={`px-2 py-1 rounded-full text-xs ${isExpired ? 'bg-rose-100 text-rose-700' : isNearExpiry ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                  {isExpired ? 'منتهي' : isNearExpiry ? 'قريب الانتهاء' : 'صالح'}
                                </span>
                              </td>
                              <td className="p-4 text-center">
                                <button 
                                  onClick={() => deleteBatch(batch.id)}
                                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {currentView === 'accounting' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-slate-500 text-sm mb-1">رصيد الصندوق الحالي</p>
                      <h2 className="text-3xl font-bold text-primary-theme-dark">
                        {formatPrice(transactions.reduce((acc, t) => t.type === 'income' ? acc + t.amount : acc - t.amount, 4500000))}
                      </h2>
                      <div className="mt-4 flex gap-2">
                        <button 
                          onClick={() => {
                            setNewTransaction({ ...newTransaction, type: 'income' });
                            setShowTransactionModal(true);
                          }}
                          className="flex-1 bg-emerald-50 text-emerald-600 py-2 rounded-xl text-sm font-bold hover:bg-emerald-100"
                        >
                          إيداع
                        </button>
                        <button 
                          onClick={() => {
                            setNewTransaction({ ...newTransaction, type: 'expense' });
                            setShowTransactionModal(true);
                          }}
                          className="flex-1 bg-rose-50 text-rose-600 py-2 rounded-xl text-sm font-bold hover:bg-rose-100"
                        >
                          سحب
                        </button>
                      </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-slate-500 text-sm mb-1">ديون الزبائن</p>
                      <h2 className="text-3xl font-bold text-amber-600">
                        {formatPrice(sales.filter(s => s.paymentMethod === 'debt').reduce((acc, s) => acc + s.total, 0))}
                      </h2>
                      <button 
                        onClick={() => handlePrintDebts('customer')}
                        className="w-full mt-4 text-amber-600 text-sm font-bold hover:underline flex items-center justify-center gap-1"
                      >
                        <Printer size={14} />
                        طباعة كشف الديون
                      </button>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-slate-500 text-sm mb-1">ديون الموردين</p>
                      <h2 className="text-3xl font-bold text-rose-600">{formatPrice(stats.totalSupplierDebt)}</h2>
                      <button 
                        onClick={() => handlePrintDebts('supplier')}
                        className="w-full mt-4 text-rose-600 text-sm font-bold hover:underline flex items-center justify-center gap-1"
                      >
                        <Printer size={14} />
                        طباعة كشف الديون
                      </button>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="font-bold text-lg">سجل الحركات المالية</h3>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            const printContent = document.getElementById('financial-log-table');
                            if (printContent) {
                              const printWindow = window.open('', '_blank');
                              if (printWindow) {
                                printWindow.document.write(`
                                  <html dir="rtl">
                                    <head>
                                      <title>سجل الحركات المالية</title>
                                      <style>
                                        body { font-family: Arial, sans-serif; padding: 20px; }
                                        table { w-full border-collapse: collapse; width: 100%; }
                                        th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
                                        th { background-color: #f2f2f2; }
                                      </style>
                                    </head>
                                    <body>
                                      <h2>سجل الحركات المالية</h2>
                                      ${printContent.outerHTML}
                                    </body>
                                  </html>
                                `);
                                printWindow.document.close();
                                printWindow.print();
                              }
                            }
                          }}
                          className="bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-slate-200 transition-colors"
                        >
                          <Printer size={16} />
                          طباعة السجل
                        </button>
                        <button 
                          onClick={handleDailyReset}
                          className="bg-amber-100 text-amber-700 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-amber-200 transition-colors"
                        >
                          <History size={16} />
                          تصفير اليومية
                        </button>
                        <button 
                          onClick={() => requireAdminAuth(() => {
                            setTransactions([]);
                            setToast({ message: 'تم تصفير سجل الحركات بنجاح', type: 'success' });
                            setTimeout(() => setToast(null), 3000);
                          })}
                          className="bg-rose-100 text-rose-700 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-rose-200 transition-colors"
                        >
                          <Trash2 size={16} />
                          تصفير السجل
                        </button>
                        <button 
                          onClick={() => setShowTransactionModal(true)}
                          className="bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-bold"
                        >
                          إضافة حركة
                        </button>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table id="financial-log-table" className="w-full text-right">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-100">
                            <th className="pb-3 font-medium">التاريخ</th>
                            <th className="pb-3 font-medium">النوع</th>
                            <th className="pb-3 font-medium">الوصف</th>
                            <th className="pb-3 font-medium">الفئة</th>
                            <th className="pb-3 font-medium">المبلغ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {transactions.slice().reverse().map((t, idx) => (
                            <tr key={`trans-${t.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                              <td className="py-3 text-sm">{new Date(t.date).toLocaleString('ar-IQ')}</td>
                              <td className="py-3">
                                <span className={t.type === 'income' || t.type === 'sale_debt_payment' ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                                  {t.type === 'income' ? 'دخل' : t.type === 'sale_debt_payment' ? 'تسديد دين مريض' : 'مصروف'}
                                </span>
                              </td>
                              <td className="py-3">{t.description}</td>
                              <td className="py-3 text-sm text-slate-500">{t.category}</td>
                              <td className={`py-3 font-bold ${t.type === 'income' || t.type === 'sale_debt_payment' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {t.type === 'income' || t.type === 'sale_debt_payment' ? '+' : '-'}{formatPrice(t.amount)}
                              </td>
                            </tr>
                          ))}
                          {transactions.length === 0 && (
                            <tr>
                              <td colSpan={5} className="py-10 text-center text-slate-400">لا توجد حركات مالية مسجلة بعد</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'prescriptions' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">الوصفات الطبية المصروفة</h2>
                    <button 
                      onClick={() => {
                        setPrescriptionCart([]);
                        setPrescriptionPatient('');
                        setPrescriptionDoctor('');
                      }}
                      className="bg-emerald-500 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-600 transition-all"
                    >
                      <Plus size={20} />
                      وصفة جديدة
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1">
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                          <FileText className="text-primary-theme" />
                          تسجيل وصفة
                        </h3>
                        
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-600">اسم المريض</label>
                            <div className="relative">
                              <input 
                                type="text" 
                                list="patients-list"
                                value={prescriptionPatient}
                                onChange={e => setPrescriptionPatient(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                                placeholder="أدخل اسم المريض..." 
                              />
                              <datalist id="patients-list">
                                {patients.map((p, idx) => <option key={`patient-${p}-${idx}`} value={p} />)}
                              </datalist>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-600">اسم الطبيب (اختياري)</label>
                            <input 
                              type="text" 
                              value={prescriptionDoctor}
                              onChange={e => setPrescriptionDoctor(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                              placeholder="د. فلان..." 
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-600">إضافة أدوية</label>
                            <div className="flex items-center gap-2">
                              <div className="relative flex-1">
                                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input 
                                  type="text" 
                                  value={prescriptionSearch}
                                  onChange={e => setPrescriptionSearch(e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-10 pl-4 outline-none focus:ring-2 focus:ring-emerald-500" 
                                  placeholder="ابحث عن دواء (اسم، باركود)..." 
                                />
                                
                                {prescriptionSearch && (
                                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-[200px] overflow-y-auto">
                                    {drugs.filter(d => 
                                      d.commercialName.toLowerCase().includes(prescriptionSearch.toLowerCase()) ||
                                      d.scientificName.toLowerCase().includes(prescriptionSearch.toLowerCase()) ||
                                      (d.barcode && d.barcode.includes(prescriptionSearch))
                                    ).map((drug, idx) => {
                                      const drugBatch = batches.find(b => b.drugId === drug.id && b.quantityStrips > 0);
                                      return (
                                        <button 
                                          key={`presc-drug-${drug.id}-${idx}`}
                                          onClick={() => {
                                            if (drugBatch) addToPrescriptionCart(drug, drugBatch);
                                            setPrescriptionSearch('');
                                          }}
                                          className="w-full text-right p-3 hover:bg-slate-50 border-b border-slate-50 last:border-0 flex justify-between items-center"
                                        >
                                          <div>
                                            <p className="font-bold text-sm">{drug.commercialName}</p>
                                            <p className="text-[10px] text-slate-500">{drug.scientificName}</p>
                                          </div>
                                          <Plus size={14} className="text-primary-theme" />
                                        </button>
                                      );
                                    })}
                                    {drugs.filter(d => 
                                      d.commercialName.toLowerCase().includes(prescriptionSearch.toLowerCase()) ||
                                      d.scientificName.toLowerCase().includes(prescriptionSearch.toLowerCase()) ||
                                      (d.barcode && d.barcode.includes(prescriptionSearch))
                                    ).length === 0 && (
                                      <div className="p-4 text-center text-slate-500 text-sm">
                                        لم يتم العثور على أدوية
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                              <button 
                                onClick={() => {
                                  const input = document.querySelector('input[placeholder*="ابحث عن دواء (اسم، باركود)"]') as HTMLInputElement;
                                  if (input) input.focus();
                                }}
                                className="bg-slate-100 p-2 rounded-xl hover:bg-slate-200 transition-colors"
                              >
                                <Barcode size={20} className="text-slate-600" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-600">طريقة الدفع</label>
                            <div className="flex gap-2">
                              <button 
                                onClick={() => setPrescriptionPaymentMethod('cash')}
                                className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${prescriptionPaymentMethod === 'cash' ? 'bg-emerald-500 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                              >
                                نقداً
                              </button>
                              <button 
                                onClick={() => setPrescriptionPaymentMethod('debt')}
                                className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${prescriptionPaymentMethod === 'debt' ? 'bg-emerald-500 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                              >
                                دين
                              </button>
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            {prescriptionCart.length > 0 ? (
                              prescriptionCart.map((item, idx) => {
                                const drug = drugs.find(d => d.id === item.drugId);
                                return (
                                  <div key={`${item.batchId}-${item.unit}-${idx}`} className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                                    <div className="flex flex-col">
                                      <span className="text-xs font-bold">{drug?.commercialName}</span>
                                      <span className="text-[10px] text-slate-500">{item.quantity} شريط</span>
                                    </div>
                                    <button 
                                      onClick={() => setPrescriptionCart(prescriptionCart.filter((_, i) => i !== idx))}
                                      className="text-rose-500 hover:bg-rose-50 p-1 rounded"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                );
                              })
                            ) : (
                              <div className="min-h-[100px] border-2 border-dashed border-slate-100 rounded-xl flex items-center justify-center text-slate-400 text-sm">
                                لم يتم إضافة أدوية بعد
                              </div>
                            )}
                          </div>

                          {prescriptionCart.length > 0 && (
                            <div className="space-y-4 pt-4 border-t border-slate-100">
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => setPrescriptionDiscountType(prescriptionDiscountType === 'percent' ? null : 'percent')}
                                  className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${prescriptionDiscountType === 'percent' ? 'bg-emerald-500 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                                >
                                  نسبة %
                                </button>
                                <button 
                                  onClick={() => setPrescriptionDiscountType(prescriptionDiscountType === 'amount' ? null : 'amount')}
                                  className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${prescriptionDiscountType === 'amount' ? 'bg-emerald-500 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                                >
                                  مبلغ
                                </button>
                              </div>

                              {prescriptionDiscountType && (
                                <div className="flex items-center gap-2">
                                  <input 
                                    type="number" 
                                    value={prescriptionDiscountValue || ''}
                                    onChange={e => setPrescriptionDiscountValue(Number(e.target.value))}
                                    onBlur={e => prescriptionDiscountType === 'amount' && handlePriceBlur(Number(e.target.value), setPrescriptionDiscountValue)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                                    placeholder={prescriptionDiscountType === 'percent' ? 'نسبة الخصم %' : 'مبلغ الخصم'}
                                  />
                                </div>
                              )}
                              
                              <div className="flex justify-between items-center font-bold text-lg">
                                <span>الإجمالي:</span>
                                <span>
                                  {formatPrice(Math.max(0, 
                                    prescriptionCart.reduce((acc, item) => acc + (item.price * item.quantity), 0) - 
                                    (prescriptionDiscountType === 'percent' 
                                      ? (prescriptionCart.reduce((acc, item) => acc + (item.price * item.quantity), 0) * prescriptionDiscountValue / 100)
                                      : (prescriptionDiscountType === 'amount' ? prescriptionDiscountValue : 0))
                                  ))}
                                </span>
                              </div>
                            </div>
                          )}

                          <div className="pt-4 border-t border-slate-100 flex gap-2">
                            <button 
                              onClick={handleSavePrescription}
                              className="flex-1 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
                            >
                              <Save size={18} />
                              صرف وحفظ
                            </button>
                            <button 
                              onClick={() => {
                                if (prescriptionCart.length === 0) {
                                  setToast({ message: 'يرجى إضافة دواء واحد على الأقل', type: 'error' });
                                  setTimeout(() => setToast(null), 3000);
                                  return;
                                }
                                const subtotal = prescriptionCart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
                                let finalTotal = subtotal;
                                if (prescriptionDiscountType === 'percent') {
                                  finalTotal = subtotal - (subtotal * (prescriptionDiscountValue / 100));
                                } else if (prescriptionDiscountType === 'amount') {
                                  finalTotal = subtotal - prescriptionDiscountValue;
                                }
                                finalTotal = Math.max(0, finalTotal);

                                const tempSale: Sale = {
                                  id: 'preview',
                                  date: new Date().toISOString(),
                                  items: prescriptionCart,
                                  total: finalTotal,
                                  paymentMethod: 'cash',
                                  patientName: prescriptionPatient || 'غير محدد'
                                };
                                setLastCompletedSale(tempSale);
                                setPrintType('prescription');
                                setShowPrintModal(true);
                              }}
                              className="bg-slate-100 text-slate-600 p-3 rounded-xl hover:bg-slate-200 transition-all"
                            >
                              <Printer size={20} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-2">
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                          <History className="text-slate-400" />
                          آخر الوصفات المصروفة
                        </h3>
                        <div className="space-y-4">
                          {prescriptions.slice().reverse().map((p, idx) => (
                            <div key={`presc-${p.id}-${idx}`} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center hover:bg-white hover:shadow-md transition-all">
                              <div>
                                <h5 className="font-bold text-slate-800">{p.patientName}</h5>
                                <p className="text-xs text-slate-500">
                                  {p.items.length} أدوية • {p.doctorName ? `د. ${p.doctorName}` : 'بدون طبيب'} • {new Date(p.date).toLocaleString('ar-IQ')}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  <p className="font-bold text-emerald-600">{formatPrice(p.total)}</p>
                                  <div className="flex gap-2 justify-end">
                                    <button 
                                      onClick={() => {
                                        setLastCompletedSale({
                                          id: p.id,
                                          date: p.date,
                                          items: p.items,
                                          total: p.total,
                                          paymentMethod: 'cash'
                                        });
                                        setPrintType('invoice');
                                        setShowPrintModal(true);
                                      }}
                                      className="text-[10px] text-emerald-600 hover:underline font-bold"
                                    >
                                      طباعة
                                    </button>
                                    <button 
                                      onClick={() => {
                                        const sale = sales.find(s => s.id === p.id);
                                        if (sale) {
                                          setLastCompletedSale(sale);
                                          setPrintType('prescription');
                                          setShowPrintModal(true);
                                        }
                                      }}
                                      className="text-[10px] text-emerald-600 hover:underline font-bold"
                                    >
                                      وصفة
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                          {prescriptions.length === 0 && (
                            <div className="text-center py-12 text-slate-400">
                              <FileText size={48} className="mx-auto mb-3 opacity-20" />
                              <p>لا توجد وصفات محفوظة حالياً</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'history' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">سجل الإجراءات والوصفات</h2>
                    <div className="flex gap-4 items-center">
                      <select 
                        onChange={e => setHistoryFilter(e.target.value)}
                        className="bg-white border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="all">الكل</option>
                        <option value="sales">المبيعات</option>
                        <option value="inventory">المخزون</option>
                        <option value="purchases">المشتريات</option>
                        <option value="prescriptions">الوصفات</option>
                      </select>
                      <button 
                        onClick={() => {
                          const printWindow = window.open('', '_blank');
                          if (printWindow) {
                            const filteredHistory = [
                              ...actionLogs.map(log => ({ ...log, type: 'action', section: log.section })),
                              ...prescriptions.map(p => ({ id: p.id, date: p.date, section: 'prescriptions', description: `وصفة طبية للمريض: ${p.patientName}` })),
                              ...sales.map(s => ({ id: s.id, date: s.date, section: 'sales', description: `عملية صرف بقيمة: ${s.total}` }))
                            ]
                            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                            .filter(item => historyFilter === 'all' || item.section === historyFilter);

                            printWindow.document.write(`
                              <html dir="rtl">
                                <head>
                                  <title>سجل الإجراءات والوصفات</title>
                                  <style>
                                    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap');
                                    body { font-family: 'Cairo', sans-serif; padding: 20px; }
                                    .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #10b981; padding-bottom: 10px; }
                                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                                    th, td { border: 1px solid #e2e8f0; padding: 12px; text-align: right; }
                                    th { background-color: #f8fafc; color: #0f172a; }
                                    .section-badge { background-color: #d1fae5; color: #065f46; padding: 4px 8px; border-radius: 9999px; font-size: 12px; }
                                  </style>
                                </head>
                                <body>
                                  <div class="header">
                                    <h1>${pharmacyInfo.name}</h1>
                                    <h2>سجل الإجراءات والوصفات</h2>
                                    <p>تاريخ الطباعة: ${new Date().toLocaleString('ar-IQ')}</p>
                                  </div>
                                  <table>
                                    <thead>
                                      <tr>
                                        <th>التاريخ والوقت</th>
                                        <th>القسم</th>
                                        <th>التفاصيل</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      ${filteredHistory.map(item => `
                                        <tr>
                                          <td>${new Date(item.date).toLocaleString('ar-IQ')}</td>
                                          <td><span class="section-badge">${item.section}</span></td>
                                          <td>${item.description}</td>
                                        </tr>
                                      `).join('')}
                                    </tbody>
                                  </table>
                                  <script>
                                    window.onload = () => { window.print(); window.close(); };
                                  </script>
                                </body>
                              </html>
                            `);
                            printWindow.document.close();
                          }
                        }}
                        className="bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-200 transition-all"
                      >
                        <Printer size={20} />
                        طباعة السجل
                      </button>
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="space-y-4">
                      {[
                        ...actionLogs.map(log => ({ ...log, type: 'action', section: log.section })),
                        ...prescriptions.map(p => ({ id: p.id, date: p.date, section: 'prescriptions', description: `وصفة طبية للمريض: ${p.patientName}`, original: p })),
                        ...sales.map(s => ({ id: s.id, date: s.date, section: 'sales', description: `عملية صرف بقيمة: ${s.total}`, original: s }))
                      ]
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .filter(item => historyFilter === 'all' || item.section === historyFilter)
                      .map((item, idx) => (
                        <div key={`${item.section}-${item.id}-${idx}`} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center">
                          <div>
                            <h5 className="font-bold text-slate-800">{item.description}</h5>
                            <p className="text-xs text-slate-500">{new Date(item.date).toLocaleString('ar-EG')}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full">{item.section}</span>
                            {(item.section === 'sales' || item.section === 'prescriptions') && (
                              <button 
                                onClick={() => {
                                  if (item.section === 'sales') {
                                    setLastCompletedSale(item.original as Sale);
                                    setPrintType('invoice');
                                    setShowPrintModal(true);
                                  } else if (item.section === 'prescriptions') {
                                    const p = item.original as Prescription;
                                    setLastCompletedSale({
                                      id: p.id,
                                      items: p.items,
                                      total: p.total,
                                      date: p.date,
                                      paymentMethod: 'cash',
                                      patientName: p.patientName
                                    });
                                    setPrintType('prescription');
                                    setShowPrintModal(true);
                                  }
                                }}
                                className="text-emerald-600 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 p-2 rounded-lg transition-colors"
                                title="عرض التفاصيل"
                              >
                                <Eye size={18} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'requests' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">طلبات المرضى الخاصة</h2>
                    <div className="flex gap-2">
                      <button 
                        onClick={handlePrintPatientRequests}
                        className="bg-white border border-slate-200 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
                      >
                        <Printer size={20} className="text-primary-theme" />
                        طباعة الطلبات
                      </button>
                      <button 
                        onClick={() => setShowPatientRequestModal(true)}
                        className="bg-primary-theme text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-primary-theme-dark transition-all shadow-lg shadow-primary-theme/20"
                      >
                        <Plus size={20} />
                        طلب جديد
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <table className="w-full text-right">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-4 font-bold text-slate-600">المريض</th>
                          <th className="px-6 py-4 font-bold text-slate-600">الدواء المطلوب</th>
                          <th className="px-6 py-4 font-bold text-slate-600">رقم الهاتف</th>
                          <th className="px-6 py-4 font-bold text-slate-600">التاريخ</th>
                          <th className="px-6 py-4 font-bold text-slate-600">الحالة</th>
                          <th className="px-6 py-4 font-bold text-slate-600">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {patientRequests.map((request, idx) => (
                          <tr key={`req-${request.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4 font-bold">{request.patientName}</td>
                            <td className="px-6 py-4">{request.drugName}</td>
                            <td className="px-6 py-4 font-mono">{request.phoneNumber}</td>
                            <td className="px-6 py-4 text-sm text-slate-500">{new Date(request.date).toLocaleDateString('ar-IQ')}</td>
                            <td className="px-6 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                request.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                request.status === 'ordered' ? 'bg-blue-100 text-blue-700' :
                                'bg-emerald-100 text-emerald-700'
                              }`}>
                                {request.status === 'pending' ? 'قيد الانتظار' :
                                 request.status === 'ordered' ? 'تم الطلب' : 'تم التوفير'}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex gap-2">
                                {request.status === 'pending' && (
                                  <button 
                                    onClick={() => setPatientRequests(patientRequests.map(r => r.id === request.id ? {...r, status: 'ordered'} : r))}
                                    className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg transition-all"
                                    title="تم الطلب من المذخر"
                                  >
                                    <Truck size={18} />
                                  </button>
                                )}
                                {request.status !== 'available' && (
                                  <button 
                                    onClick={() => setPatientRequests(patientRequests.map(r => r.id === request.id ? {...r, status: 'available'} : r))}
                                    className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition-all"
                                    title="تم التوفير"
                                  >
                                    <CheckCircle2 size={18} />
                                  </button>
                                )}
                                <button 
                                  onClick={() => setPatientRequests(patientRequests.filter(r => r.id !== request.id))}
                                  className="text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition-all"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {patientRequests.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                              <UserPlus size={48} className="mx-auto mb-3 opacity-20" />
                              <p>لا توجد طلبات مرضى حالياً</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {currentView === 'users' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">إدارة المستخدمين والصلاحيات</h2>
                    <button 
                      onClick={() => {
                        setNewUser({ role: 'pharmacist', status: 'active', shiftStart: '08:00', shiftEnd: '16:00', username: '', password: '' });
                        setShowUserModal(true);
                      }}
                      className="bg-emerald-500 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-600 transition-all"
                    >
                      <Plus size={20} />
                      إضافة مستخدم جديد
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {users.map((user, idx) => {
                      const todayLog = shiftLogs.find(log => log.userId === user.id && log.date === new Date().toISOString().split('T')[0]);
                      
                      return (
                        <div key={`user-${user.id}-${idx}`} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
                          <div className="flex items-center gap-4">
                              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl font-bold border-2 border-emerald-500">
                                <UserIcon size={32} />
                              </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-lg">{user.name}</h4>
                              <p className="text-sm text-slate-500">
                                {user.role === 'admin' ? 'مدير النظام' : user.role === 'pharmacist' ? 'صيدلي' : 'كاشير'}
                              </p>
                              <div className="mt-2 flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${user.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                                <span className="text-xs text-slate-400">{user.status === 'active' ? 'نشط' : 'مقيد'}</span>
                              </div>
                            </div>
                            {currentUser?.role === 'admin' && (
                              <button 
                                onClick={() => {
                                  setEditingUser(user);
                                  setShowEditUserModal(true);
                                }}
                                className="p-2 text-slate-400 hover:text-primary-theme"
                              >
                                <Settings size={20} />
                              </button>
                            )}
                          </div>
                          
                          <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                            <div className="space-y-1">
                              <p className="text-slate-400">الشفت</p>
                              <p className="font-bold">{user.shiftStart} - {user.shiftEnd}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-slate-400">حالة اليوم</p>
                              {todayLog ? (
                                <div className="space-y-1">
                                  <p className={`font-bold ${todayLog.isLate ? 'text-rose-600' : 'text-emerald-600'}`}>
                                    {todayLog.isLate ? `متأخر ${todayLog.lateMinutes} د` : 'منتظم'}
                                  </p>
                                  {currentUser?.role === 'admin' && todayLog.isLate && (
                                    <button 
                                      onClick={() => handleResetLateness(todayLog.id)}
                                      className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full hover:bg-emerald-200 transition-colors mt-1 block"
                                    >
                                      تصفير التأخير
                                    </button>
                                  )}
                                  {todayLog.isOvertime && (
                                    <div className="mt-1">
                                      <p className="text-emerald-600 font-bold">
                                        إضافي: {todayLog.overtimeMinutes} د
                                      </p>
                                      {currentUser?.role === 'admin' && (
                                        <button 
                                          onClick={() => handleResetOvertime(todayLog.id)}
                                          className="text-[10px] bg-amber-100 text-amber-700 px-2 py-1 rounded-full hover:bg-amber-200 transition-colors mt-1 block"
                                        >
                                          تصفير الوقت الزائد
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <p className="text-slate-300 italic">لم يسجل دخول</p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-12 space-y-6">
                    <div className="flex justify-between items-center border-b pb-4">
                      <h3 className="text-xl font-bold flex items-center gap-2">
                        <Users className="text-primary-theme" />
                        نظام بديل الصيدلاني (Substitutes)
                      </h3>
                      <button 
                        onClick={() => setShowSubstituteModal(true)}
                        className="bg-white border border-slate-200 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
                      >
                        <Plus size={20} className="text-primary-theme" />
                        إضافة بديل جديد
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {substitutes.map((sub, idx) => (
                        <div key={`sub-${sub.id}-${idx}`} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-bold text-lg">{sub.name}</h4>
                              <p className="text-sm text-slate-500">{sub.shiftDate}</p>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs ${sub.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {sub.status === 'paid' ? 'تم الدفع' : 'قيد الانتظار'}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 mb-2">
                            <p className="text-xs text-slate-500 mb-1">ناب عن الصيدلاني:</p>
                            <p className="font-bold text-sm text-slate-700">{sub.replacedPharmacistName || 'غير محدد'}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div className="space-y-1">
                              <p className="text-slate-400">الوقت</p>
                              <p className="font-bold">{sub.shiftStart} - {sub.shiftEnd}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-slate-400">السعر المتفق</p>
                              <p className="font-bold text-emerald-600">{formatPrice(sub.agreedPrice)}</p>
                            </div>
                          </div>
                          {sub.status === 'pending' && (
                            <button 
                              onClick={() => setSubstitutes(substitutes.map(s => s.id === sub.id ? {...s, status: 'paid'} : s))}
                              className="w-full mt-2 py-2 bg-emerald-50 text-emerald-600 rounded-xl font-bold hover:bg-emerald-100 transition-colors"
                            >
                              تأكيد الدفع
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'settings' && (
                <div className="max-w-4xl mx-auto space-y-6">
                  <h2 className="text-2xl font-bold">إعدادات النظام</h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                      <h3 className="font-bold text-lg border-b pb-2">تخصيص المظهر (الثيم)</h3>
                      <div className="space-y-6">
                        <div className="space-y-4">
                          <label className="text-sm font-bold text-slate-600">قوالب الألوان الجاهزة</label>
                          
                          <div className="space-y-6">
                            {['modern', 'traditional', 'dual'].map(type => (
                              <div key={type} className="space-y-2">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                  {type === 'modern' ? 'عصرية' : type === 'traditional' ? 'تقليدية' : 'مزدوجة اللون'}
                                </h4>
                                <div className="grid grid-cols-2 gap-3">
                                  {THEME_PRESETS.filter(p => p.type === type).map(preset => (
                                    <button
                                      key={preset.id}
                                      onClick={() => handleUpdateTheme({ primaryColor: preset.primary, secondaryColor: preset.secondary })}
                                      className={`p-3 rounded-xl border-2 transition-all flex flex-col gap-2 ${
                                        theme.primaryColor === preset.primary && theme.secondaryColor === preset.secondary
                                          ? 'border-primary-theme bg-primary-theme-light'
                                          : 'border-slate-100 hover:border-slate-200'
                                      }`}
                                    >
                                      <div className="flex gap-1 h-3 w-full rounded-full overflow-hidden">
                                        <div className="flex-1" style={{ backgroundColor: preset.primary }}></div>
                                        <div className="flex-1" style={{ backgroundColor: preset.secondary }}></div>
                                      </div>
                                      <span className="text-xs font-bold text-center">{preset.name}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-bold text-slate-600">تخصيص يدوي (اللون الأساسي)</label>
                          <div className="flex flex-wrap gap-2">
                            {['#1e293b', '#334155', '#475569', '#111827', '#1f2937', '#374151', '#0f172a', '#1e1b4b', '#312e81', '#1e3a8a', '#1e40af', '#1e3a5f'].map(color => (
                              <button 
                                key={color}
                                onClick={() => handleUpdateTheme({ primaryColor: color })}
                                className={`w-8 h-8 rounded-full border-2 ${theme.primaryColor === color ? 'border-slate-800' : 'border-transparent'}`}
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-slate-600">حجم الخط ({Math.round(theme.fontScale * 100)}%)</label>
                          <input 
                            type="range" 
                            min="0.8" 
                            max="1.5" 
                            step="0.1" 
                            value={theme.fontScale}
                            onChange={(e) => handleUpdateTheme({ fontScale: Number(e.target.value) })}
                            className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-primary-theme"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                      <h3 className="font-bold text-lg border-b pb-2">الأمان والحماية</h3>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-slate-600">المتبقي من فترة التسجيل</label>
                          <RemainingTime expiryDate={systemConfig.activationExpiry} />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-slate-600">رمز الدخول (PIN)</label>
                          <input 
                            type="password" 
                            maxLength={4}
                            placeholder="****"
                            value={securityPin}
                            onChange={(e) => setSecurityPin(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500 text-center tracking-[1em]"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-slate-600">مدة التمديد</label>
                          <div className="grid grid-cols-4 gap-2">
                            <input type="number" placeholder="أيام" value={extensionDays} onChange={e => setExtensionDays(Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2 outline-none focus:ring-2 focus:ring-emerald-500 text-center" />
                            <input type="number" placeholder="ساعات" value={extensionHours} onChange={e => setExtensionHours(Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2 outline-none focus:ring-2 focus:ring-emerald-500 text-center" />
                            <input type="number" placeholder="دقائق" value={extensionMinutes} onChange={e => setExtensionMinutes(Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2 outline-none focus:ring-2 focus:ring-emerald-500 text-center" />
                            <input type="number" placeholder="ثواني" value={extensionSeconds} onChange={e => setExtensionSeconds(Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2 outline-none focus:ring-2 focus:ring-emerald-500 text-center" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <button 
                            onClick={() => {
                              const newRequest: ExtensionRequest = {
                                id: Math.random().toString(36).substr(2, 9),
                                status: 'requested',
                                days: extensionDays,
                                hours: extensionHours,
                                minutes: extensionMinutes,
                                seconds: extensionSeconds,
                                createdAt: new Date().toISOString()
                              };
                              setSystemConfig({...systemConfig, extensionRequests: [...systemConfig.extensionRequests, newRequest]});
                              setToast({ message: 'تم إرسال طلب التمديد بنجاح', type: 'success' });
                            }}
                            className="w-full bg-primary-theme text-white py-2 rounded-xl font-bold hover:bg-primary-theme-dark transition-all"
                          >
                            طلب رمز تمديد
                          </button>
                        </div>
                        {currentUser?.role === 'admin' && (
                          <div className="space-y-2 pt-4 border-t border-slate-100">
                            <label className="text-sm font-bold text-rose-600">رمز صلاحيات المدير (للاستخدام مرة واحدة)</label>
                            <div className="flex gap-2">
                              <input 
                                type="text" 
                                readOnly
                                value={adminOverrideCode}
                                className="w-full bg-rose-50 border border-rose-200 rounded-xl py-2 px-3 outline-none text-center tracking-[0.5em] font-bold text-rose-700"
                              />
                              <button 
                                onClick={() => {
                                  setAdminOverrideCode(Math.floor(1000 + Math.random() * 9000).toString());
                                  setToast({ message: 'تم توليد رمز جديد بنجاح', type: 'success' });
                                  setTimeout(() => setToast(null), 3000);
                                }}
                                className="bg-rose-100 text-rose-700 px-4 rounded-xl font-bold hover:bg-rose-200 transition-colors whitespace-nowrap"
                              >
                                توليد جديد
                              </button>
                            </div>
                            <p className="text-xs text-slate-500">استخدم هذا الرمز لإعطاء صلاحية مؤقتة للموظفين لتصفير السجلات أو الديون.</p>
                          </div>
                        )}
                        <button className="w-full bg-slate-800 text-white py-2 rounded-xl font-bold hover:bg-slate-900 transition-all">
                          تحديث كلمة المرور
                        </button>
                      </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                      <h3 className="font-bold text-lg border-b pb-2">معلومات الصيدلية</h3>
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-500">اسم الصيدلية</label>
                          <input 
                            type="text" 
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 outline-none focus:ring-2 focus:ring-primary-theme" 
                            value={pharmacyInfo.name} 
                            onChange={(e) => handleUpdatePharmacyInfo({ name: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-500">العنوان</label>
                          <input 
                            type="text" 
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 outline-none focus:ring-2 focus:ring-primary-theme" 
                            value={pharmacyInfo.address} 
                            onChange={(e) => handleUpdatePharmacyInfo({ address: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-500">رقم الهاتف</label>
                          <input 
                            type="text" 
                            className={`w-full bg-slate-50 border rounded-lg py-2 px-3 outline-none focus:ring-2 focus:ring-primary-theme ${!validatePhone(pharmacyInfo.phone) ? 'border-rose-300' : 'border-slate-200'}`} 
                            value={pharmacyInfo.phone} 
                            maxLength={11}
                            onChange={(e) => handleUpdatePharmacyInfo({ phone: e.target.value })}
                          />
                          <p className="text-[10px] text-slate-400">يجب أن يتكون من 11 رقماً</p>
                        </div>
                        <button 
                          onClick={() => {
                            localStorage.setItem('pharmacyInfo', JSON.stringify(pharmacyInfo));
                            setToast({ message: 'تم حفظ معلومات الصيدلية بنجاح', type: 'success' });
                            setTimeout(() => setToast(null), 3000);
                          }}
                          className="w-full bg-primary-theme text-white py-2 rounded-xl font-bold hover:bg-primary-theme-dark transition-all mt-2"
                        >
                          حفظ التغييرات
                        </button>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                      <div className="flex items-center gap-2 border-b pb-2">
                        <Printer className="w-5 h-5 text-blue-600" />
                        <h3 className="font-bold text-lg">قوالب الطباعة</h3>
                      </div>
                      <div className="space-y-4">
                        <div className="flex flex-col gap-2">
                          <label className="text-sm font-medium">القالب المختار</label>
                          <select 
                            value={selectedTemplateId}
                            onChange={(e) => setSelectedTemplateId(e.target.value)}
                            className="p-2 border rounded-xl text-sm"
                          >
                            {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>
                        <button 
                          onClick={() => { setEditingTemplate(null); setShowTemplateModal(true); }}
                          className="w-full bg-blue-50 text-blue-600 py-2 rounded-xl text-sm font-bold hover:bg-blue-100"
                        >
                          إضافة قالب جديد
                        </button>
                        <button 
                          onClick={() => { 
                            const template = templates.find(t => t.id === selectedTemplateId);
                            if (template) { setEditingTemplate(template); setShowTemplateModal(true); }
                          }}
                          className="w-full bg-slate-50 text-slate-600 py-2 rounded-xl text-sm font-bold hover:bg-slate-100"
                        >
                          تعديل القالب المختار
                        </button>
                      </div>
                    </div>

                    {showTemplateModal && (
                      <TemplateDesigner 
                        template={editingTemplate || { id: '', name: 'قالب جديد', width: '80mm', pharmacyName: '', pharmacyPhone: '', headerFontSize: 'text-base', showScientificName: true, showBoxPrice: true, footerMessage: '', margin: 'p-4', primaryColor: 'emerald-600' }}
                        onUpdate={setEditingTemplate}
                        onClose={() => setShowTemplateModal(false)}
                        onSave={() => {
                          if (editingTemplate) {
                            setTemplates(templates.map(t => t.id === editingTemplate.id ? editingTemplate : t));
                          } else {
                            setTemplates([...templates, { ...editingTemplate!, id: Math.random().toString(36).substr(2, 9) }]);
                          }
                          setShowTemplateModal(false);
                        }}
                      />
                    )}

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                      <h3 className="font-bold text-lg border-b pb-2 flex items-center gap-2">
                        <LifeBuoy className="text-rose-500" size={20} />
                        الدعم الفني وحالة الطوارئ
                      </h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-rose-50 rounded-xl border border-rose-100">
                          <div>
                            <p className="text-rose-900 font-bold text-sm">حالة الطوارئ (Emergency)</p>
                            <p className="text-rose-600 text-[10px]">تفعيل هذا الخيار يرسل إشعاراً فورياً لمنصب النظام للتدخل.</p>
                          </div>
                          <button 
                            onClick={() => {
                              const newStatus = systemConfig.emergencyStatus === 'emergency' ? 'normal' : 'emergency';
                              const newConfig = { ...systemConfig, emergencyStatus: newStatus };
                              setSystemConfig(newConfig);
                              localforage.setItem('systemConfig', newConfig);
                              setToast({ message: `تم ${newStatus === 'emergency' ? 'تفعيل' : 'إلغاء'} حالة الطوارئ`, type: newStatus === 'emergency' ? 'error' : 'success' });
                              setTimeout(() => setToast(null), 3000);
                            }}
                            className={`px-4 py-2 rounded-lg font-bold text-xs transition-all ${systemConfig.emergencyStatus === 'emergency' ? 'bg-rose-600 text-white shadow-lg shadow-rose-200' : 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50'}`}
                          >
                            {systemConfig.emergencyStatus === 'emergency' ? 'نشطة حالياً' : 'تفعيل الطوارئ'}
                          </button>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500">الموقع الملاحي (GPS)</label>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => {
                                if (navigator.geolocation) {
                                  navigator.geolocation.getCurrentPosition((position) => {
                                    const newConfig = {
                                      ...systemConfig,
                                      location: { lat: position.coords.latitude, lng: position.coords.longitude }
                                    };
                                    setSystemConfig(newConfig);
                                    localforage.setItem('systemConfig', newConfig);
                                    setToast({ message: 'تم تحديث الموقع بنجاح', type: 'success' });
                                    setTimeout(() => setToast(null), 3000);
                                  });
                                }
                              }}
                              className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-xl text-xs font-bold hover:bg-slate-200 flex items-center justify-center gap-2"
                            >
                              <MapPin size={14} />
                              تحديث الموقع
                            </button>
                            {systemConfig.location && (
                              <a 
                                href={`https://www.google.com/maps?q=${systemConfig.location.lat},${systemConfig.location.lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-4 bg-emerald-50 text-emerald-600 py-2 rounded-xl text-xs font-bold hover:bg-emerald-100 flex items-center justify-center"
                              >
                                <Navigation size={14} />
                              </a>
                            )}
                          </div>
                        </div>

                        <button 
                          onClick={() => setShowSupportChat(true)}
                          className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-100"
                        >
                          <MessageSquare size={18} />
                          فتح محادثة مع الدعم الفني
                        </button>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 md:col-span-2">
                      <h3 className="font-bold text-lg border-b pb-2">إدارة البيانات</h3>
                      <div className="flex flex-wrap gap-3">
                        <button className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-100">تصدير البيانات (Excel)</button>
                        <button 
                          onClick={exportBackup}
                          className="bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl text-sm font-bold hover:bg-emerald-100"
                        >
                          نسخ احتياطي الآن (JSON)
                        </button>
                        <button className="bg-rose-50 text-rose-600 px-4 py-2 rounded-xl text-sm font-bold hover:bg-rose-100">تصفير المخزون (تحذير)</button>
                      </div>
                    </div>

                    {currentUser?.username === 'installer' && (
                      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-700 shadow-xl space-y-4 md:col-span-2">
                        <div className="flex items-center gap-3 text-amber-400 border-b border-slate-700 pb-2">
                          <ShieldAlert size={24} />
                          <h3 className="font-bold text-lg">لوحة تحكم منصب النظام (Installer)</h3>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-slate-800 rounded-xl border border-slate-700">
                          <div>
                            <p className="text-white font-bold">إظهار بيانات الدخول التجريبية</p>
                            <p className="text-slate-400 text-xs">عند التفعيل، ستظهر بيانات الدخول في صفحة تسجيل الدخول لأول مستخدم فقط.</p>
                          </div>
                          <button 
                            onClick={() => {
                              const newVal = !systemSettings.showDemoHints;
                              setSystemSettings({ ...systemSettings, showDemoHints: newVal });
                              if (!newVal) localStorage.setItem('hasSeenDemoHints', 'true');
                              else localStorage.removeItem('hasSeenDemoHints');
                              setToast({ message: `تم ${newVal ? 'تفعيل' : 'إلغاء'} إظهار البيانات التجريبية`, type: 'success' });
                              setTimeout(() => setToast(null), 3000);
                            }}
                            className={`px-6 py-2 rounded-xl font-bold transition-all ${systemSettings.showDemoHints ? 'bg-amber-500 text-slate-900' : 'bg-slate-700 text-slate-400'}`}
                          >
                            {systemSettings.showDemoHints ? 'مفعل' : 'معطل'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-slate-800 rounded-xl border border-slate-700">
                          <div>
                            <p className="text-white font-bold">حساب منصب النظام</p>
                            <p className="text-slate-400 text-xs">تفعيل أو تعطيل حساب منصب النظام (Installer) لتسجيل الدخول.</p>
                          </div>
                          <button 
                            onClick={() => {
                              const newVal = !systemConfig.installerLocked;
                              const newConfig = { ...systemConfig, installerLocked: newVal };
                              setSystemConfig(newConfig);
                              localforage.setItem('systemConfig', newConfig);
                              setToast({ message: `تم ${newVal ? 'تعطيل' : 'تفعيل'} حساب منصب النظام`, type: 'success' });
                              setTimeout(() => setToast(null), 3000);
                            }}
                            className={`px-6 py-2 rounded-xl font-bold transition-all ${!systemConfig.installerLocked ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}
                          >
                            {!systemConfig.installerLocked ? 'مفعل' : 'معطل'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-slate-800 rounded-xl border border-slate-700">
                          <div>
                            <p className="text-white font-bold">النسخ الاحتياطي لقاعدة البيانات</p>
                            <p className="text-slate-400 text-xs">
                              يتم الحفظ التلقائي كل 5 دقائق. آخر حفظ: {systemConfig.lastBackupDate ? new Date(systemConfig.lastBackupDate).toLocaleString('ar-IQ') : 'لم يتم الحفظ بعد'}
                            </p>
                          </div>
                          <button 
                            onClick={async () => {
                              try {
                                const data = {
                                  drugs, batches, sales, transactions, users, shiftLogs, systemConfig, pharmacyInfo, theme
                                };
                                const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `pharmacy_backup_${new Date().toISOString().split('T')[0]}.json`;
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                URL.revokeObjectURL(url);
                                setToast({ message: 'تم تصدير قاعدة البيانات بنجاح', type: 'success' });
                                setTimeout(() => setToast(null), 3000);
                              } catch (e) {
                                setToast({ message: 'حدث خطأ أثناء التصدير', type: 'error' });
                                setTimeout(() => setToast(null), 3000);
                              }
                            }}
                            className="px-6 py-2 rounded-xl font-bold transition-all bg-blue-500 text-white hover:bg-blue-600"
                          >
                            تحميل نسخة
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>

    <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className={`fixed bottom-8 left-1/2 z-[200] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border ${toast.type === 'success' ? 'bg-emerald-500 border-emerald-400 text-white' : 'bg-rose-500 border-rose-400 text-white'}`}
          >
            {toast.type === 'success' ? <Barcode size={20} /> : <AlertTriangle size={20} />}
            <span className="font-bold">{toast.message}</span>
          </motion.div>
        )}

        {showAdminAuthModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-rose-50">
                <h3 className="text-xl font-bold text-rose-900">مصادقة المدير</h3>
                <button onClick={() => {
                  setShowAdminAuthModal(false);
                  setAdminAuthPassword('');
                  setAdminAuthAction(null);
                }} className="p-2 hover:bg-rose-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <p className="text-sm text-slate-600">هذا الإجراء يتطلب صلاحيات المدير. يرجى إدخال رمز التحقق (الذي يتم توليده من قبل المدير).</p>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">رمز التحقق</label>
                  <input 
                    type="password" 
                    value={adminAuthPassword}
                    onChange={e => setAdminAuthPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-rose-500 text-center tracking-[0.5em] font-bold text-lg" 
                    placeholder="****"
                    autoFocus
                  />
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button 
                  onClick={handleAdminAuth}
                  className="flex-1 bg-rose-500 text-white py-3 rounded-xl font-bold hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20"
                >
                  تأكيد
                </button>
                <button 
                  onClick={() => {
                    setShowAdminAuthModal(false);
                    setAdminAuthPassword('');
                    setAdminAuthAction(null);
                  }}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showAddDrugModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-2xl my-8 overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-primary-theme-light">
                <h3 className="text-xl font-bold text-primary-theme-dark">إضافة علاج جديد مع الكمية الأولى</h3>
                <button onClick={() => setShowAddDrugModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto max-h-[70vh] space-y-6">
                {/* Image Upload Section */}
                <div className="flex flex-col items-center gap-4 p-4 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  {newDrug.image ? (
                    <div className="relative w-32 h-32 rounded-xl overflow-hidden shadow-md">
                      <img src={newDrug.image} alt="Drug" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <button 
                        onClick={() => setNewDrug({...newDrug, image: ''})}
                        className="absolute top-1 right-1 bg-rose-500 text-white p-1 rounded-full shadow-lg"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="w-32 h-32 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-2">
                      <Pill size={32} />
                      <span className="text-[10px] font-bold">صورة العلاج</span>
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/*"
                    id="drug-image"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setNewDrug({...newDrug, image: reader.result as string});
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                  <label htmlFor="drug-image" className="bg-white border border-slate-200 px-4 py-1.5 rounded-lg text-sm font-bold cursor-pointer hover:bg-slate-50 transition-all">
                    تحميل صورة
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-400 text-xs uppercase tracking-wider">المعلومات الأساسية</h4>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">الاسم التجاري *</label>
                      <input 
                        type="text" 
                        value={newDrug.commercialName}
                        onChange={e => setNewDrug({...newDrug, commercialName: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        placeholder="مثلاً: Panadol"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">الاسم العلمي *</label>
                      <input 
                        type="text" 
                        value={newDrug.scientificName}
                        onChange={e => setNewDrug({...newDrug, scientificName: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        placeholder="مثلاً: Paracetamol"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">صنف العلاج</label>
                        <input 
                          type="text" 
                          value={newDrug.category}
                          onChange={e => setNewDrug({...newDrug, category: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                          placeholder="مسكن، مضاد..."
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">الحد الأدنى للمخزون</label>
                        <input 
                          type="number" 
                          value={newDrug.minStockLevel}
                          onChange={e => setNewDrug({...newDrug, minStockLevel: Number(e.target.value)})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                          placeholder="10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">نوع الجرعة</label>
                      <div className="flex gap-2">
                        <select 
                          value={['tablet', 'capsule', 'syrup', 'injection', 'cream', 'other'].includes(newDrug.type) ? newDrug.type : 'custom'}
                          onChange={e => {
                            if (e.target.value !== 'custom') {
                              setNewDrug({...newDrug, type: e.target.value});
                            } else {
                              setNewDrug({...newDrug, type: ''});
                            }
                          }}
                          className="w-1/2 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <option value="tablet">حبوب</option>
                          <option value="capsule">كبسول</option>
                          <option value="syrup">شراب</option>
                          <option value="injection">حقنة</option>
                          <option value="cream">مرهم</option>
                          <option value="other">أخرى</option>
                          <option value="custom">مخصص...</option>
                        </select>
                        <input 
                          type="text"
                          value={['tablet', 'capsule', 'syrup', 'injection', 'cream', 'other'].includes(newDrug.type) ? '' : newDrug.type}
                          onChange={e => setNewDrug({...newDrug, type: e.target.value})}
                          placeholder="نوع نادر..."
                          className="w-1/2 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pricing & Quantity */}
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-400 text-xs uppercase tracking-wider">الأسعار والكميات</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">عدد الباكيتات</label>
                        <input 
                          type="number" 
                          value={newDrug.quantityBoxes || ''}
                          onChange={e => setNewDrug({...newDrug, quantityBoxes: Number(e.target.value)})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">أشرطة مفردة</label>
                        <input 
                          type="number" 
                          value={newDrug.quantityStrips || ''}
                          onChange={e => setNewDrug({...newDrug, quantityStrips: Number(e.target.value)})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">أشرطة/باكيت</label>
                        <input 
                          type="number" 
                          value={newDrug.stripsPerBox || ''}
                          onChange={e => {
                            const stripsPerBox = Number(e.target.value);
                            setNewDrug({
                              ...newDrug, 
                              stripsPerBox,
                              stripPrice: Math.round(newDrug.sellPrice / (stripsPerBox || 1))
                            });
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                          placeholder="1"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">شراء الباكيت</label>
                        <input 
                          type="number" 
                          value={newDrug.purchasePrice || ''}
                          onChange={e => setNewDrug({...newDrug, purchasePrice: Number(e.target.value)})}
                          onBlur={e => handlePriceBlur(Number(e.target.value), val => setNewDrug({...newDrug, purchasePrice: val}))}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">بيع الباكيت</label>
                        <input 
                          type="number" 
                          value={newDrug.sellPrice || ''}
                          onChange={e => {
                            const sellPrice = Number(e.target.value);
                            setNewDrug({
                              ...newDrug, 
                              sellPrice,
                              stripPrice: Math.round(sellPrice / (newDrug.stripsPerBox || 1))
                            });
                          }}
                          onBlur={e => handlePriceBlur(Number(e.target.value), val => setNewDrug({...newDrug, sellPrice: val, stripPrice: Math.round(val / (newDrug.stripsPerBox || 1))}))}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">سعر بيع الشريط الواحد</label>
                      <input 
                        type="number" 
                        value={newDrug.stripPrice || ''}
                        onChange={e => setNewDrug({...newDrug, stripPrice: Number(e.target.value)})}
                        onBlur={e => handlePriceBlur(Number(e.target.value), val => setNewDrug({...newDrug, stripPrice: val}))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>

                {/* Dates & Batch */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-400 text-xs uppercase tracking-wider">التواريخ والوجبة</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">تاريخ الإنتاج</label>
                        <input 
                          type="date" 
                          value={newDrug.productionDate}
                          onChange={e => setNewDrug({...newDrug, productionDate: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">تاريخ الانتهاء</label>
                        <input 
                          type="date" 
                          value={newDrug.expiryDate}
                          onChange={e => setNewDrug({...newDrug, expiryDate: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-400 text-xs uppercase tracking-wider">معلومات إضافية</h4>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">المورد</label>
                      <select 
                        value={newDrug.supplierId}
                        onChange={e => setNewDrug({...newDrug, supplierId: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="">اختر المورد...</option>
                        {suppliers.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">رقم الوجبة</label>
                        <input 
                          type="text" 
                          value={newDrug.batchNumber}
                          onChange={e => setNewDrug({...newDrug, batchNumber: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">الباركود</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            value={newDrug.barcode}
                            onChange={e => setNewDrug({...newDrug, barcode: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-3 pl-10 outline-none focus:ring-2 focus:ring-emerald-500" 
                            placeholder="000000"
                          />
                          <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button 
                  onClick={handleAddDrug}
                  className="flex-1 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                >
                  حفظ العلاج والمخزون
                </button>
                <button 
                  onClick={() => setShowAddDrugModal(false)}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showEditDrugModal && editingDrug && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-primary-theme-light">
                <h3 className="text-xl font-bold text-primary-theme-dark">تعديل بيانات العلاج</h3>
                <button onClick={() => setShowEditDrugModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-8 max-h-[70vh] overflow-y-auto space-y-8 text-right">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-400 text-xs uppercase tracking-wider">المعلومات الأساسية</h4>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">الاسم التجاري</label>
                      <input 
                        type="text" 
                        value={editingDrug.commercialName}
                        onChange={e => setEditingDrug({...editingDrug, commercialName: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">الاسم العلمي</label>
                      <input 
                        type="text" 
                        value={editingDrug.scientificName}
                        onChange={e => setEditingDrug({...editingDrug, scientificName: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">الفئة</label>
                        <input 
                          type="text" 
                          value={editingDrug.category}
                          onChange={e => setEditingDrug({...editingDrug, category: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">الباركود</label>
                        <input 
                          type="text" 
                          value={editingDrug.barcode}
                          onChange={e => setEditingDrug({...editingDrug, barcode: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">الحد الأدنى للمخزون (علب)</label>
                      <input 
                        type="number" 
                        value={editingDrug.minStockLevel}
                        onChange={e => setEditingDrug({...editingDrug, minStockLevel: Number(e.target.value)})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-400 text-xs uppercase tracking-wider">نوع العلاج</h4>
                    <div className="flex gap-2">
                      <select 
                        value={['tablet', 'capsule', 'syrup', 'injection', 'cream', 'other'].includes(editingDrug.type) ? editingDrug.type : 'custom'}
                        onChange={e => {
                          if (e.target.value !== 'custom') {
                            setEditingDrug({...editingDrug, type: e.target.value});
                          } else {
                            setEditingDrug({...editingDrug, type: ''});
                          }
                        }}
                        className="w-1/2 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="tablet">حبوب</option>
                        <option value="capsule">كبسول</option>
                        <option value="syrup">شراب</option>
                        <option value="injection">حقنة</option>
                        <option value="cream">مرهم</option>
                        <option value="other">أخرى</option>
                        <option value="custom">مخصص...</option>
                      </select>
                      <input 
                        type="text"
                        value={['tablet', 'capsule', 'syrup', 'injection', 'cream', 'other'].includes(editingDrug.type) ? '' : editingDrug.type}
                        onChange={e => setEditingDrug({...editingDrug, type: e.target.value})}
                        placeholder="نوع نادر..."
                        className="w-1/2 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button 
                  onClick={handleUpdateDrug}
                  className="flex-1 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                >
                  تحديث البيانات
                </button>
                <button 
                  onClick={() => setShowEditDrugModal(false)}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showQuickStockModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-primary-theme-light">
                <h3 className="text-xl font-bold text-primary-theme-dark">إضافة سريعة للمخزون</h3>
                <button onClick={() => setShowQuickStockModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-8 space-y-6 text-right">
                {!quickStockDrug ? (
                  <div className="space-y-4">
                    <label className="text-sm font-bold text-slate-600">امسح باركود العلاج</label>
                    <div className="relative">
                      <Barcode className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                      <input 
                        autoFocus
                        type="text" 
                        value={quickStockBarcode}
                        onChange={(e) => {
                          setQuickStockBarcode(e.target.value);
                          if (e.target.value.length >= 6) handleQuickStockScan(e.target.value);
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 outline-none focus:ring-2 focus:ring-emerald-500 font-mono" 
                        placeholder="000000000000"
                      />
                    </div>
                    <p className="text-xs text-slate-400 text-center">سيتم التعرف على العلاج تلقائياً عند المسح</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center gap-4">
                      <div className="p-3 bg-white rounded-xl text-emerald-600 shadow-sm">
                        <Pill size={24} />
                      </div>
                      <div>
                        <h4 className="font-bold text-emerald-900">{quickStockDrug.commercialName}</h4>
                        <p className="text-xs text-emerald-600">{quickStockDrug.scientificName}</p>
                      </div>
                      <button 
                        onClick={() => setQuickStockDrug(null)}
                        className="mr-auto text-xs text-slate-400 hover:text-rose-500"
                      >
                        تغيير
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">عدد العلب</label>
                        <input 
                          type="number" 
                          value={quickStockData.quantityBoxes || ''}
                          onChange={e => setQuickStockData({...quickStockData, quantityBoxes: Number(e.target.value)})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">تاريخ الانتهاء</label>
                        <input 
                          type="date" 
                          value={quickStockData.expiryDate}
                          onChange={e => setQuickStockData({...quickStockData, expiryDate: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">سعر الشراء</label>
                        <input 
                          type="number" 
                          value={quickStockData.purchasePrice || ''}
                          onChange={e => setQuickStockData({...quickStockData, purchasePrice: Number(e.target.value)})}
                          onBlur={e => handlePriceBlur(Number(e.target.value), val => setQuickStockData({...quickStockData, purchasePrice: val}))}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-600">سعر البيع</label>
                        <input 
                          type="number" 
                          value={quickStockData.sellPrice || ''}
                          onChange={e => setQuickStockData({...quickStockData, sellPrice: Number(e.target.value)})}
                          onBlur={e => handlePriceBlur(Number(e.target.value), val => setQuickStockData({...quickStockData, sellPrice: val}))}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                        />
                      </div>
                    </div>

                    <button 
                      onClick={handleAddQuickStock}
                      className="w-full bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                    >
                      تأكيد الإضافة للمخزون
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {showTransactionModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
                <h3 className="text-xl font-bold text-emerald-900">تسجيل حركة مالية</h3>
                <button onClick={() => setShowTransactionModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-8 space-y-6 text-right">
                <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                  <button 
                    onClick={() => setNewTransaction({...newTransaction, type: 'income'})}
                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${newTransaction.type === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    إيداع (دخل)
                  </button>
                  <button 
                    onClick={() => setNewTransaction({...newTransaction, type: 'expense'})}
                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${newTransaction.type === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    سحب (مصروف)
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">المبلغ</label>
                    <input 
                      type="number" 
                      value={newTransaction.amount || ''}
                      onChange={e => setNewTransaction({...newTransaction, amount: Number(e.target.value)})}
                      onBlur={e => handlePriceBlur(Number(e.target.value), val => setNewTransaction({...newTransaction, amount: val}))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-emerald-500 text-lg font-bold" 
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">الوصف</label>
                    <input 
                      type="text" 
                      value={newTransaction.description}
                      onChange={e => setNewTransaction({...newTransaction, description: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-emerald-500" 
                      placeholder="مثال: فاتورة كهرباء، مبيعات نقدية..."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">الفئة</label>
                    <select 
                      value={newTransaction.category}
                      onChange={e => setNewTransaction({...newTransaction, category: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="مبيعات">مبيعات</option>
                      <option value="مشتريات">مشتريات</option>
                      <option value="خدمات">خدمات</option>
                      <option value="رواتب">رواتب</option>
                      <option value="أخرى">أخرى</option>
                    </select>
                  </div>
                </div>

                <button 
                  onClick={handleAddTransaction}
                  className={`w-full py-3 rounded-xl font-bold text-white transition-all shadow-lg ${newTransaction.type === 'income' ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20' : 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/20'}`}
                >
                  تأكيد العملية
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showSaleConfirm && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
                <h3 className="text-xl font-bold text-emerald-900 flex items-center gap-2">
                  <ShoppingCart size={24} />
                  تأكيد عملية البيع
                </h3>
                <button onClick={() => setShowSaleConfirm(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-8 space-y-6">
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <h4 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                    <Pill size={18} className="text-primary-theme" />
                    قائمة الأدوية المختارة
                  </h4>
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                    {cart.map((item, idx) => {
                      const drug = drugs.find(d => d.id === item.drugId);
                      return (
                        <div key={`${item.batchId}-${item.unit}-${idx}`} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800">{drug?.commercialName}</span>
                            <span className="text-[10px] text-slate-500">{item.quantity} {item.unit === 'box' ? 'علبة' : 'شريط'}</span>
                          </div>
                          <span className="font-bold text-emerald-600">{formatPrice(item.price * item.quantity)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2 bg-emerald-50 p-6 rounded-2xl border border-emerald-100">
                  <div className="flex justify-between text-slate-600">
                    <span>المجموع الفرعي</span>
                    <span>{formatPrice(cart.reduce((acc, item) => acc + (item.price * item.quantity), 0))}</span>
                  </div>
                  {discountType && (
                    <div className="flex justify-between text-rose-600 font-bold">
                      <span>الخصم</span>
                      <span>- {
                        formatPrice(discountType === 'percent' 
                          ? (cart.reduce((acc, item) => acc + (item.price * item.quantity), 0) * discountValue / 100)
                          : discountValue
                        )
                      }</span>
                    </div>
                  )}
                  <div className="flex justify-between text-2xl font-black text-emerald-900 pt-2 border-t border-emerald-200">
                    <span>الإجمالي النهائي</span>
                    <span>{
                      formatPrice(Math.max(0, 
                        cart.reduce((acc, item) => acc + (item.price * item.quantity), 0) - 
                        (discountType === 'percent' 
                          ? (cart.reduce((acc, item) => acc + (item.price * item.quantity), 0) * discountValue / 100)
                          : discountValue
                        )
                      ))
                    }</span>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={finalizeSale}
                    className="flex-1 bg-emerald-500 text-white py-4 rounded-2xl font-bold text-lg hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 size={24} />
                    تأكيد وإتمام العملية
                  </button>
                  <button 
                    onClick={() => setShowSaleConfirm(false)}
                    className="flex-1 bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold text-lg hover:bg-slate-200 transition-all"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {showPrintModal && lastCompletedSale && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
                <h3 className="text-xl font-bold text-emerald-900">
                  {printType === 'invoice' ? 'طباعة فاتورة بيع' : 'طباعة وصفة طبية'}
                </h3>
                <button onClick={() => setShowPrintModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div id="printable-content" className="p-8 bg-white text-right font-sans">
                {printType === 'invoice' ? (
                  /* Invoice Template */
                  <div className="invoice-template">
                    <div className="text-center border-b-2 border-slate-800 pb-4 mb-6">
                      <h2 className="text-2xl font-bold">{pharmacyInfo.name}</h2>
                      <p className="text-sm text-slate-500">{pharmacyInfo.address} | هاتف: {pharmacyInfo.phone}</p>
                      <div className="mt-2 text-xs text-slate-400 flex justify-between px-4">
                        <span>رقم الفاتورة: #{lastCompletedSale.id}</span>
                        <span>التاريخ: {new Date(lastCompletedSale.date).toLocaleString('ar-IQ')}</span>
                      </div>
                    </div>

                    {lastCompletedSale.patientName && (
                      <div className="mb-4 text-sm flex justify-between">
                        <div>
                          <span className="font-bold">المريض: </span>
                          <span>{lastCompletedSale.patientName}</span>
                        </div>
                        {lastCompletedSale.paymentMethod === 'debt' && (
                          <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full text-[10px] font-bold">دين</span>
                        )}
                      </div>
                    )}

                    <table className="w-full border-collapse mb-6">
                      <thead>
                        <tr className="bg-slate-100 border-y border-slate-300">
                          <th className="p-2 text-right text-xs font-bold">العلاج</th>
                          <th className="p-2 text-center text-xs font-bold">الكمية</th>
                          <th className="p-2 text-left text-xs font-bold">السعر</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {lastCompletedSale.items.map((item, idx) => {
                          const drug = drugs.find(d => d.id === item.drugId);
                          return (
                            <tr key={`sale-item-${item.batchId}-${item.unit}-${idx}`}>
                              <td className="p-2 text-sm">{drug?.commercialName}</td>
                              <td className="p-2 text-center text-sm">{item.quantity} {item.unit === 'box' ? 'علبة' : 'شريط'}</td>
                              <td className="p-2 text-left text-sm">{formatPrice(item.price * item.quantity)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-slate-800 font-bold">
                          <td colSpan={2} className="p-2 text-right">المجموع الكلي</td>
                          <td className="p-2 text-left text-emerald-700">{formatPrice(lastCompletedSale.total)}</td>
                        </tr>
                      </tfoot>
                    </table>

                    <div className="text-center text-[10px] text-slate-400 mt-8 border-t pt-4">
                      <p>شكراً لزيارتكم | تمنياتنا لكم بالشفاء العاجل</p>
                    </div>
                  </div>
                ) : (
                  /* Prescription Template */
                  <div className="prescription-template">
                    <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-6">
                      <div className="text-right">
                        <h2 className="text-2xl font-bold text-emerald-700">وصفة طبية</h2>
                        <p className="text-xs text-slate-500">{pharmacyInfo.name}</p>
                      </div>
                      <div className="text-left text-[10px] text-slate-400">
                        <p>التاريخ: {new Date(lastCompletedSale.date).toLocaleDateString('ar-IQ')}</p>
                        <p>الرقم: {lastCompletedSale.id === 'preview' ? '---' : lastCompletedSale.id.slice(0, 8)}</p>
                      </div>
                    </div>

                    <div className="mb-12 min-h-[200px]">
                      <div className="text-3xl font-serif text-emerald-600 mb-4 italic">Rx</div>
                      <div className="space-y-4 pr-4">
                        {lastCompletedSale.items.map((item, idx) => {
                          const drug = drugs.find(d => d.id === item.drugId);
                          return (
                            <div key={`rx-item-${item.batchId}-${item.unit}-${idx}`} className="flex flex-col">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-lg">{drug?.commercialName} ({drug?.scientificName})</span>
                                <span className="text-sm text-slate-500">الكمية: {item.quantity} {item.unit === 'box' ? 'علبة' : 'شريط'}</span>
                              </div>
                              <div className="text-xs text-slate-400 mt-1">
                                الاستخدام: ....................................................................................................
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-between items-end mt-12 border-t pt-6">
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400">ختم الصيدلية</p>
                        <div className="w-24 h-24 border-2 border-dashed border-slate-200 rounded-full flex items-center justify-center mt-2">
                          <span className="text-[8px] text-slate-300">الختم هنا</span>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="text-[10px] text-slate-400">توقيع الصيدلي</p>
                        <p className="mt-8 font-serif italic text-slate-300">Signature</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                {lastCompletedSale.id === 'preview' && (
                  <button 
                    onClick={() => {
                      handleSavePrescription();
                      setShowPrintModal(false);
                    }}
                    className="flex-1 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
                  >
                    <Save size={20} />
                    حفظ الوصفة
                  </button>
                )}
                <button 
                  onClick={() => {
                    const printContent = document.getElementById('printable-content');
                    const printWindow = window.open('', '_blank', 'width=800,height=900');
                    if (printWindow) {
                      printWindow.document.write(`
                        <html dir="rtl">
                          <head>
                            <title>${printType === 'invoice' ? 'فاتورة' : 'وصفة'} - ${lastCompletedSale.id === 'preview' ? 'معاينة' : lastCompletedSale.id}</title>
                            <style>
                              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');
                              body { font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; }
                              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                              th, td { border: 1px solid #e2e8f0; padding: 12px; text-align: right; }
                              th { background-color: #f8fafc; font-size: 12px; }
                              .text-center { text-align: center; }
                              .text-left { text-align: left; }
                              .flex { display: flex; }
                              .justify-between { justify-content: space-between; }
                              .items-center { align-items: center; }
                              .items-end { align-items: flex-end; }
                              .font-bold { font-weight: bold; }
                              .text-2xl { font-size: 24px; }
                              .text-3xl { font-size: 30px; }
                              .text-emerald-700 { color: #047857; }
                              .text-emerald-600 { color: #059669; }
                              .border-b-2 { border-bottom: 2px solid #1e293b; }
                              .border-t { border-top: 1px solid #e2e8f0; }
                              .mb-6 { margin-bottom: 24px; }
                              .mb-8 { margin-bottom: 32px; }
                              .mt-12 { margin-top: 48px; }
                              .italic { font-style: italic; }
                              .font-serif { font-family: serif; }
                              @media print {
                                body { padding: 0; }
                                .no-print { display: none; }
                              }
                            </style>
                          </head>
                          <body>
                            ${printContent?.innerHTML}
                            <script>
                              window.onload = function() {
                                window.print();
                                window.onafterprint = function() { window.close(); };
                              };
                            </script>
                          </body>
                        </html>
                      `);
                      printWindow.document.close();
                    }
                  }}
                  className={`flex-1 ${lastCompletedSale.id === 'preview' ? 'bg-slate-800 hover:bg-slate-900' : 'bg-emerald-500 hover:bg-emerald-600'} text-white py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2`}
                >
                  <FileText size={20} />
                  طباعة الآن
                </button>
                <button 
                  onClick={() => setShowPrintModal(false)}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  إغلاق
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {confirmDeleteBatch && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl"
            >
              <div className="p-6 text-center">
                <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 size={32} />
                </div>
                <h3 className="text-xl font-bold mb-2">تأكيد الحذف</h3>
                <p className="text-slate-500 text-sm">
                  هل أنت متأكد من حذف هذه الوجبة؟ لا يمكن التراجع عن هذا الإجراء.
                </p>
              </div>
              <div className="p-4 bg-slate-50 flex gap-3">
                <button 
                  onClick={() => confirmDeleteBatchAction(confirmDeleteBatch)}
                  className="flex-1 bg-rose-500 text-white py-2 rounded-xl font-bold hover:bg-rose-600 transition-all"
                >
                  نعم، احذف
                </button>
                <button 
                  onClick={() => setConfirmDeleteBatch(null)}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 py-2 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
        
        {confirmDeleteUser && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl"
            >
              <div className="p-6 text-center">
                <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 size={32} />
                </div>
                <h3 className="text-xl font-bold mb-2">تأكيد الحذف</h3>
                <p className="text-slate-500 text-sm">
                  هل أنت متأكد من حذف هذا المستخدم؟ لا يمكن التراجع عن هذا الإجراء.
                </p>
              </div>
              <div className="p-4 bg-slate-50 flex gap-3">
                <button 
                  onClick={() => handleDeleteUser(confirmDeleteUser)}
                  className="flex-1 bg-rose-500 text-white py-2 rounded-xl font-bold hover:bg-rose-600 transition-all"
                >
                  نعم، احذف
                </button>
                <button 
                  onClick={() => setConfirmDeleteUser(null)}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 py-2 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
        
        {confirmDelete && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl"
            >
              <div className="p-6 text-center">
                <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 size={32} />
                </div>
                <h3 className="text-xl font-bold mb-2">تأكيد الحذف</h3>
                <p className="text-slate-500 text-sm">
                  هل أنت متأكد من حذف هذا الدواء؟ سيتم حذف كافة الوجبات المرتبطة به أيضاً ولا يمكن التراجع عن هذا الإجراء.
                </p>
              </div>
              <div className="p-4 bg-slate-50 flex gap-3">
                <button 
                  onClick={() => deleteDrug(confirmDelete)}
                  className="flex-1 bg-rose-500 text-white py-2 rounded-xl font-bold hover:bg-rose-600 transition-all"
                >
                  نعم، احذف
                </button>
                <button 
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 py-2 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showPaymentModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
                <h3 className="text-xl font-bold text-emerald-900">
                  {paymentTarget === 'supplier' ? 'تسديد دين مورد' : 'تسديد دين زبون'}
                </h3>
                <button onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentAmount(0);
                  setSelectedDebtId(null);
                }} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">المبلغ المسدد (د.ع)</label>
                  <input 
                    type="number" 
                    value={paymentAmount || ''}
                    onChange={e => setPaymentAmount(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-emerald-500 text-lg font-bold" 
                    placeholder="0"
                    autoFocus
                  />
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button 
                  onClick={handlePayDebt}
                  className="flex-1 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                >
                  تأكيد التسديد
                </button>
                <button 
                  onClick={() => {
                    setShowPaymentModal(false);
                    setPaymentAmount(0);
                    setSelectedDebtId(null);
                  }}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showDebtReport && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-amber-50">
                <div className="flex items-center gap-4">
                  <h3 className="text-xl font-bold text-amber-900">كشف الديون التفصيلي - {debtType === 'customer' ? 'الزبائن' : 'الموردين'}</h3>
                  <button 
                    onClick={() => {
                      if (debtType === 'customer') {
                        handleClearCustomerDebt();
                      } else {
                        handleClearSupplierDebt();
                      }
                    }}
                    className="bg-rose-100 text-rose-700 px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-rose-200 transition-colors flex items-center gap-1"
                  >
                    <Trash2 size={16} />
                    تصفير كل الديون
                  </button>
                </div>
                <button onClick={() => setShowDebtReport(false)} className="p-2 hover:bg-amber-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 max-h-[70vh] overflow-y-auto text-right">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="p-3">الاسم</th>
                      <th className="p-3">التاريخ</th>
                      <th className="p-3">المبلغ الإجمالي</th>
                      <th className="p-3">الحالة</th>
                      <th className="p-3">الإجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {debtType === 'customer' ? (
                      sales.filter(s => s.paymentMethod === 'debt').length > 0 ? (
                        sales.filter(s => s.paymentMethod === 'debt').map((sale, idx) => (
                          <tr key={`debt-sale-${sale.id}-${idx}`} className="hover:bg-slate-50">
                            <td className="p-3 font-bold">{sale.patientName || 'زبون عام'}</td>
                            <td className="p-3 text-sm">{new Date(sale.date).toLocaleDateString('ar-IQ')}</td>
                            <td className="p-3 font-bold text-rose-600">{formatPrice(sale.total)}</td>
                            <td className="p-3">
                              <span className="bg-rose-100 text-rose-700 px-2 py-1 rounded-full text-xs font-bold">غير مسدد</span>
                            </td>
                            <td className="p-3">
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => {
                                    setPaymentTarget('customer');
                                    setSelectedDebtId(sale.id);
                                    setShowPaymentModal(true);
                                  }}
                                  className="text-emerald-600 text-xs font-bold hover:underline"
                                >
                                  تسديد جزئي/كلي
                                </button>
                                {sale.patientName && (
                                  <button 
                                    onClick={() => handleClearCustomerDebt(undefined, sale.patientName)}
                                    className="text-rose-600 text-xs font-bold hover:underline"
                                  >
                                    تصفير كل ديون الزبون
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr className="text-center py-10">
                          <td colSpan={5} className="p-10 text-slate-400">لا توجد ديون زبائن مسجلة حالياً</td>
                        </tr>
                      )
                    ) : (
                      transactions.filter(t => t.type === 'purchase_debt').length > 0 ? (
                        transactions.filter(t => t.type === 'purchase_debt').map((transaction, idx) => (
                          <tr key={`debt-trans-${transaction.id}-${idx}`} className="hover:bg-slate-50">
                            <td className="p-3 font-bold">{transaction.description.split('(')[1]?.replace(')', '') || 'مورد غير معروف'}</td>
                            <td className="p-3 text-sm">{new Date(transaction.date).toLocaleDateString('ar-IQ')}</td>
                            <td className="p-3 font-bold text-rose-600">{formatPrice(transaction.amount)}</td>
                            <td className="p-3">
                              <span className="bg-rose-100 text-rose-700 px-2 py-1 rounded-full text-xs font-bold">غير مسدد</span>
                            </td>
                            <td className="p-3 flex gap-2">
                              <button 
                                onClick={() => {
                                  setPaymentTarget('supplier');
                                  setSelectedDebtId(transaction.id);
                                  setShowPaymentModal(true);
                                }}
                                className="text-emerald-600 text-xs font-bold hover:underline"
                              >
                                تسديد جزئي/كلي
                              </button>
                              <button 
                                onClick={() => handleClearSupplierDebt(transaction.id)}
                                className="text-rose-600 text-xs font-bold hover:underline"
                              >
                                تصفير
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr className="text-center py-10">
                          <td colSpan={5} className="p-10 text-slate-400">لا توجد ديون موردين مسجلة حالياً</td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        )}

        {showSupplierDebtRepaymentModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-rose-50">
                <h3 className="text-xl font-bold text-rose-900">تسديد دين للمورد</h3>
                <button onClick={() => setShowSupplierDebtRepaymentModal(false)} className="p-2 hover:bg-rose-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">المورد (المذخر)</label>
                  <select 
                    value={supplierDebtRepaymentForm.supplierId}
                    onChange={e => setSupplierDebtRepaymentForm({...supplierDebtRepaymentForm, supplierId: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="">اختر المورد...</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">مبلغ التسديد (د.ع)</label>
                    <input 
                      type="number" 
                      value={supplierDebtRepaymentForm.amount || ''}
                      onChange={e => setSupplierDebtRepaymentForm({...supplierDebtRepaymentForm, amount: Number(e.target.value)})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-rose-500" 
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">حالة التسديد</label>
                    <select 
                      value={supplierDebtRepaymentForm.status}
                      onChange={e => setSupplierDebtRepaymentForm({...supplierDebtRepaymentForm, status: e.target.value as any})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      <option value="جزئي">تسديد جزئي</option>
                      <option value="كامل">تسديد كامل</option>
                    </select>
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">الدين الحالي:</span>
                    <span className="font-bold text-rose-600">
                      {formatPrice(
                        supplierDebtRepaymentForm.supplierId 
                          ? transactions.filter(t => t.type === 'purchase_debt' && t.description.includes(suppliers.find(s => s.id === supplierDebtRepaymentForm.supplierId)?.name || '')).reduce((acc, t) => acc + t.amount, 0) -
                            transactions.filter(t => t.type === 'purchase_debt_payment' && t.description.includes(suppliers.find(s => s.id === supplierDebtRepaymentForm.supplierId)?.name || '')).reduce((acc, t) => acc + t.amount, 0)
                          : stats.totalSupplierDebt
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm border-t border-slate-200 pt-2">
                    <span className="text-slate-500">المتبقي بعد التسديد:</span>
                    <span className="font-bold text-slate-800">
                      {formatPrice(
                        Math.max(0, (
                          supplierDebtRepaymentForm.supplierId 
                            ? transactions.filter(t => t.type === 'purchase_debt' && t.description.includes(suppliers.find(s => s.id === supplierDebtRepaymentForm.supplierId)?.name || '')).reduce((acc, t) => acc + t.amount, 0)
                            : stats.totalSupplierDebt
                        ) - supplierDebtRepaymentForm.amount)
                      )}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">تاريخ التسديد</label>
                  <input 
                    type="date" 
                    value={supplierDebtRepaymentForm.date}
                    onChange={e => setSupplierDebtRepaymentForm({...supplierDebtRepaymentForm, date: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-rose-500" 
                  />
                </div>
                <div className="p-4 bg-rose-50 rounded-xl border border-rose-100">
                  <p className="text-xs text-rose-700 font-bold">ملاحظة: سيتم خصم هذا المبلغ من رصيد الصندوق كحركة سحب.</p>
                </div>
                <button 
                  onClick={handleSupplierRepayment}
                  className="w-full bg-rose-500 text-white py-3 rounded-xl font-bold hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20"
                >
                  تأكيد عملية السحب والتسديد
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showPatientDebtRepaymentModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
                <h3 className="text-xl font-bold text-emerald-900">تسديد دين من مريض</h3>
                <button onClick={() => setShowPatientDebtRepaymentModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">اسم المريض (المدين)</label>
                  <input 
                    type="text" 
                    list="patients-list"
                    value={patientDebtRepaymentForm.patientName}
                    onChange={e => setPatientDebtRepaymentForm({...patientDebtRepaymentForm, patientName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    placeholder="أدخل أو اختر اسم المريض..."
                  />
                  <datalist id="patients-list">
                    {[...new Set(sales.map(s => s.patientName).filter(Boolean))].map((p, idx) => (
                      <option key={`patient-opt-${idx}-${p}`} value={p} />
                    ))}
                  </datalist>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">مبلغ التسديد (د.ع)</label>
                    <input 
                      type="number" 
                      value={patientDebtRepaymentForm.amount || ''}
                      disabled={patientDebtRepaymentForm.status === 'كامل'}
                      onChange={e => setPatientDebtRepaymentForm({...patientDebtRepaymentForm, amount: Number(e.target.value)})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-400" 
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">حالة التسديد</label>
                    <select 
                      value={patientDebtRepaymentForm.status}
                      onChange={e => {
                        const status = e.target.value as 'جزئي' | 'كامل';
                        const remainingDebt = patientDebtRepaymentForm.patientName
                          ? sales.filter(s => s.patientName === patientDebtRepaymentForm.patientName && s.paymentMethod === 'debt').reduce((acc, s) => acc + (s.total - (s.paidAmount || 0)), 0)
                          : stats.totalCustomerDebt;
                        setPatientDebtRepaymentForm({
                          ...patientDebtRepaymentForm,
                          status,
                          amount: status === 'كامل' ? remainingDebt : patientDebtRepaymentForm.amount
                        });
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="جزئي">تسديد جزئي</option>
                      <option value="كامل">تسديد كامل</option>
                    </select>
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">الدين الحالي:</span>
                    <span className="font-bold text-amber-600">
                      {formatPrice(
                        patientDebtRepaymentForm.patientName
                          ? sales.filter(s => s.patientName === patientDebtRepaymentForm.patientName && s.paymentMethod === 'debt').reduce((acc, s) => acc + (s.total - (s.paidAmount || 0)), 0) -
                            transactions.filter(t => t.type === 'sale_debt_payment' && t.description.includes(patientDebtRepaymentForm.patientName)).reduce((acc, t) => acc + t.amount, 0)
                          : stats.totalCustomerDebt
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm border-t border-slate-200 pt-2">
                    <span className="text-slate-500">المتبقي بعد التسديد:</span>
                    <span className="font-bold text-slate-800">
                      {formatPrice(
                        Math.max(0, (
                          patientDebtRepaymentForm.patientName
                            ? sales.filter(s => s.patientName === patientDebtRepaymentForm.patientName && s.paymentMethod === 'debt').reduce((acc, s) => acc + (s.total - (s.paidAmount || 0)), 0)
                            : stats.totalCustomerDebt
                        ) - patientDebtRepaymentForm.amount)
                      )}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">تاريخ التسديد</label>
                  <input 
                    type="date" 
                    value={patientDebtRepaymentForm.date}
                    onChange={e => setPatientDebtRepaymentForm({...patientDebtRepaymentForm, date: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                  />
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                  <p className="text-xs text-emerald-700 font-bold">ملاحظة: سيتم إضافة هذا المبلغ إلى رصيد الصندوق كحركة إيداع.</p>
                </div>
                <button 
                  onClick={handlePatientRepayment}
                  className="w-full bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                >
                  تأكيد عملية الإيداع والاستلام
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showUserModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
                <h3 className="text-xl font-bold text-emerald-900">إضافة مستخدم جديد</h3>
                <button onClick={() => setShowUserModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">الاسم الكامل</label>
                  <input 
                    type="text" 
                    value={newUser.name || ''}
                    onChange={e => setNewUser({...newUser, name: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">اسم المستخدم</label>
                    <input 
                      type="text" 
                      value={newUser.username || ''}
                      onChange={e => setNewUser({...newUser, username: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">كلمة المرور</label>
                    <input 
                      type="password" 
                      value={newUser.password || ''}
                      onChange={e => setNewUser({...newUser, password: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">الصلاحية</label>
                    <select 
                      value={newUser.role}
                      onChange={e => setNewUser({...newUser, role: e.target.value as any})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="pharmacist">صيدلي</option>
                      <option value="cashier">كاشير</option>
                      <option value="admin">مدير</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">رقم الهاتف</label>
                    <input 
                      type="text" 
                      value={newUser.phone || ''}
                      onChange={e => setNewUser({...newUser, phone: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">بداية الشفت</label>
                    <input 
                      type="time" 
                      value={newUser.shiftStart}
                      onChange={e => setNewUser({...newUser, shiftStart: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">نهاية الشفت</label>
                    <input 
                      type="time" 
                      value={newUser.shiftEnd}
                      onChange={e => setNewUser({...newUser, shiftEnd: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                </div>
                <button 
                  onClick={handleAddUser}
                  className="w-full bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all"
                >
                  إضافة المستخدم
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showSubstituteModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="text-xl font-bold text-slate-900">إضافة بديل صيدلاني</h3>
                <button onClick={() => setShowSubstituteModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">اسم البديل</label>
                  <input 
                    type="text" 
                    value={newSubstitute.name || ''}
                    onChange={e => setNewSubstitute({...newSubstitute, name: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    placeholder="الاسم الكامل"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">اسم الصيدلاني الذي ناب عنه</label>
                  <select
                    value={newSubstitute.replacedPharmacistName || ''}
                    onChange={e => setNewSubstitute({...newSubstitute, replacedPharmacistName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">اختر الصيدلاني...</option>
                    {users.filter(u => u.role === 'pharmacist' || u.role === 'admin').map(u => (
                      <option key={u.id} value={u.name}>{u.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">التاريخ</label>
                  <input 
                    type="date" 
                    value={newSubstitute.shiftDate}
                    onChange={e => setNewSubstitute({...newSubstitute, shiftDate: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">بداية الشفت</label>
                    <input 
                      type="time" 
                      value={newSubstitute.shiftStart}
                      onChange={e => setNewSubstitute({...newSubstitute, shiftStart: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">نهاية الشفت</label>
                    <input 
                      type="time" 
                      value={newSubstitute.shiftEnd}
                      onChange={e => setNewSubstitute({...newSubstitute, shiftEnd: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">السعر المتفق عليه (د.ع)</label>
                  <input 
                    type="number" 
                    value={newSubstitute.agreedPrice || ''}
                    onChange={e => setNewSubstitute({...newSubstitute, agreedPrice: Number(e.target.value)})}
                    onBlur={e => handlePriceBlur(Number(e.target.value), val => setNewSubstitute({...newSubstitute, agreedPrice: val}))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    placeholder="0"
                  />
                </div>
                <button 
                  onClick={handleAddSubstitute}
                  className="w-full py-3 bg-emerald-500 text-white rounded-xl font-bold text-lg hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 mt-4"
                >
                  حفظ البيانات
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showBoxBalanceModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
                <h3 className="text-xl font-bold text-emerald-900">تعديل رصيد الصندوق</h3>
                <button onClick={() => setShowBoxBalanceModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">الرصيد الحالي (د.ع)</label>
                  <input 
                    type="number" 
                    value={newBoxBalance}
                    onChange={e => setNewBoxBalance(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-xl text-center" 
                    placeholder="0"
                  />
                </div>
                <button 
                  onClick={handleSetBoxBalance}
                  className="w-full py-3 bg-emerald-500 text-white rounded-xl font-bold text-lg hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 mt-4"
                >
                  حفظ الرصيد الجديد
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showEditUserModal && editingUser && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-amber-50">
                <h3 className="text-xl font-bold text-amber-900">تعديل بيانات المستخدم</h3>
                <button onClick={() => setShowEditUserModal(false)} className="p-2 hover:bg-amber-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">الحالة</label>
                  <select 
                    value={editingUser.status}
                    onChange={e => setEditingUser({...editingUser, status: e.target.value as any})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="active">نشط</option>
                    <option value="restricted">مقيد (قفل الحساب)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">الاسم الكامل</label>
                  <input 
                    type="text" 
                    value={editingUser.name}
                    onChange={e => setEditingUser({...editingUser, name: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                  />
                </div>
                {currentUser?.role === 'admin' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">اسم المستخدم</label>
                      <input 
                        type="text" 
                        value={editingUser.username}
                        onChange={e => setEditingUser({...editingUser, username: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600">كلمة المرور</label>
                      <input 
                        type="password" 
                        value={editingUser.password}
                        onChange={e => setEditingUser({...editingUser, password: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                      />
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">بداية الشفت</label>
                    <input 
                      type="time" 
                      value={editingUser.shiftStart}
                      onChange={e => setEditingUser({...editingUser, shiftStart: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-600">نهاية الشفت</label>
                    <input 
                      type="time" 
                      value={editingUser.shiftEnd}
                      onChange={e => setEditingUser({...editingUser, shiftEnd: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={handleUpdateUser}
                    className="flex-1 bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all"
                  >
                    تحديث البيانات
                  </button>
                  <button 
                    onClick={() => handleResetUserPassword(editingUser.id)}
                    className="flex-1 bg-amber-50 text-amber-600 py-3 rounded-xl font-bold hover:bg-amber-100 transition-all"
                  >
                    تصفير الرمز
                  </button>
                  <button 
                    onClick={() => {
                      if(window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
                        setUsers(users.filter(u => u.id !== editingUser.id));
                        setShowEditUserModal(false);
                        setToast({ message: 'تم حذف المستخدم بنجاح', type: 'success' });
                        setTimeout(() => setToast(null), 3000);
                      }
                    }}
                    className="flex-1 bg-rose-50 text-rose-600 py-3 rounded-xl font-bold hover:bg-rose-100 transition-all"
                  >
                    حذف
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {showPatientRequestModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
                <h3 className="text-xl font-bold text-emerald-900">تسجيل طلب مريض</h3>
                <button onClick={() => setShowPatientRequestModal(false)} className="p-2 hover:bg-emerald-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-right">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">اسم المريض</label>
                  <input 
                    type="text" 
                    value={newPatientRequest.patientName || ''}
                    onChange={e => setNewPatientRequest({...newPatientRequest, patientName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    placeholder="أدخل اسم المريض..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">الدواء المطلوب</label>
                  <input 
                    type="text" 
                    value={newPatientRequest.drugName || ''}
                    onChange={e => setNewPatientRequest({...newPatientRequest, drugName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                    placeholder="اسم الدواء والتركيز..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">رقم الهاتف</label>
                  <input 
                    type="text" 
                    value={newPatientRequest.phoneNumber || ''}
                    onChange={e => setNewPatientRequest({...newPatientRequest, phoneNumber: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500 font-mono" 
                    placeholder="07xxxxxxxx"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600">ملاحظات إضافية</label>
                  <textarea 
                    value={newPatientRequest.notes || ''}
                    onChange={e => setNewPatientRequest({...newPatientRequest, notes: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:ring-2 focus:ring-emerald-500 h-24 resize-none" 
                    placeholder="أي تفاصيل أخرى..."
                  />
                </div>
                <button 
                  onClick={handleAddPatientRequest}
                  className="w-full bg-emerald-500 text-white py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                >
                  حفظ الطلب
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showSupportChat && (
          <div className="fixed bottom-24 right-8 z-[150] w-96 h-[500px] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden" dir="rtl">
            <div className="p-4 bg-primary-theme text-white flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <LifeBuoy size={24} />
                </div>
                <div>
                  <h4 className="font-black text-sm">الدعم الفني والطوارئ</h4>
                  <p className="text-[10px] text-white/70 font-bold">مطور النظام متصل الآن</p>
                </div>
              </div>
              <button onClick={() => setShowSupportChat(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
              {(!systemConfig.supportMessages || systemConfig.supportMessages.length === 0) ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <MessageSquare size={48} className="text-slate-200" />
                  <p className="text-xs text-slate-400 font-bold leading-relaxed">أهلاً بك. يمكنك مراسلة المطور مباشرة هنا في حالة وجود أي مشكلة تقنية أو حالة طوارئ.</p>
                </div>
              ) : (
                systemConfig.supportMessages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.sender === 'pharmacy' ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-[85%] p-3 rounded-2xl text-xs font-bold shadow-sm ${
                      msg.sender === 'pharmacy' 
                      ? 'bg-white text-slate-700 border border-slate-100 rounded-tr-none' 
                      : 'bg-primary-theme text-white rounded-tl-none'
                    }`}>
                      {msg.text}
                      <p className={`text-[8px] mt-1 ${msg.sender === 'pharmacy' ? 'text-slate-400' : 'text-white/60'}`}>
                        {new Date(msg.timestamp).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 border-t border-slate-100 bg-white">
              <div className="flex gap-2">
                <input 
                  type="text"
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && supportMessage.trim()) {
                      const newMessage = {
                        id: `pharm-msg-enter-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        sender: 'pharmacy' as const,
                        text: supportMessage,
                        timestamp: new Date().toISOString()
                      };
                      const newConfig = {
                        ...systemConfig,
                        supportMessages: [...(systemConfig.supportMessages || []), newMessage]
                      };
                      setSystemConfig(newConfig);
                      localforage.setItem('systemConfig', newConfig);
                      setSupportMessage('');
                      
                      if (systemConfig.emergencyStatus === 'emergency') {
                        setTimeout(() => {
                          const devResponse = {
                            id: `dev-resp-emergency-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            sender: 'developer' as const,
                            text: 'تم استلام بلاغ الطوارئ. نحن نتابع النظام الآن وسنقوم بالإصلاح فوراً.',
                            timestamp: new Date().toISOString()
                          };
                          setSystemConfig(prev => ({
                            ...prev,
                            supportMessages: [...(prev.supportMessages || []), devResponse]
                          }));
                        }, 3000);
                      } else {
                        setTimeout(() => {
                          const devResponse = {
                            id: `dev-resp-normal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            sender: 'developer' as const,
                            text: 'شكراً لتواصلك معنا. تم استلام رسالتك وسيقوم فريق الدعم الفني بالرد عليك في أقرب وقت ممكن.',
                            timestamp: new Date().toISOString()
                          };
                          setSystemConfig(prev => ({
                            ...prev,
                            supportMessages: [...(prev.supportMessages || []), devResponse]
                          }));
                        }, 2000);
                      }
                    }
                  }}
                  placeholder="اكتب رسالتك هنا..."
                  className="flex-1 bg-slate-100 border-none rounded-xl py-2 px-4 outline-none focus:ring-2 focus:ring-primary-theme font-bold text-xs"
                />
                <button 
                  onClick={() => {
                    if (supportMessage.trim()) {
                      const newMessage = {
                        id: `pharm-msg-click-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        sender: 'pharmacy' as const,
                        text: supportMessage,
                        timestamp: new Date().toISOString()
                      };
                      const newConfig = {
                        ...systemConfig,
                        supportMessages: [...(systemConfig.supportMessages || []), newMessage]
                      };
                      setSystemConfig(newConfig);
                      localforage.setItem('systemConfig', newConfig);
                      setSupportMessage('');
                      
                      setTimeout(() => {
                        const devResponse = {
                          id: `dev-resp-click-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                          sender: 'developer' as const,
                          text: 'شكراً لتواصلك معنا. تم استلام رسالتك وسيقوم فريق الدعم الفني بالرد عليك في أقرب وقت ممكن.',
                          timestamp: new Date().toISOString()
                        };
                        setSystemConfig(prev => ({
                          ...prev,
                          supportMessages: [...(prev.supportMessages || []), devResponse]
                        }));
                      }, 2000);
                    }
                  }}
                  className="bg-primary-theme text-white p-2 rounded-xl hover:bg-primary-theme-dark transition-all shadow-lg shadow-primary-theme/20"
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Floating Support Button */}
        {isLoggedIn && (
          <button 
            onClick={() => setShowSupportChat(!showSupportChat)}
            className={`fixed bottom-8 right-8 z-[140] w-14 h-14 rounded-full flex items-center justify-center text-white shadow-2xl transition-all hover:scale-110 active:scale-90 ${systemConfig.emergencyStatus === 'emergency' ? 'bg-rose-600 animate-bounce' : 'bg-primary-theme'}`}
          >
            {showSupportChat ? <X size={24} /> : (systemConfig.emergencyStatus === 'emergency' ? <ShieldAlert size={24} /> : <LifeBuoy size={24} />)}
            {systemConfig.emergencyStatus === 'emergency' && !showSupportChat && (
              <span className="absolute -top-1 -left-1 w-4 h-4 bg-white rounded-full animate-ping" />
            )}
          </button>
        )}
      </AnimatePresence>
    </>
  );
}

// Sub-components
function StatCard({ title, value, icon: Icon, color, trend }: { title: string; value: string; icon: any; color: string; trend?: string }) {
  const colors: Record<string, string> = {
    primary: 'bg-primary-theme',
    secondary: 'bg-secondary-theme',
    rose: 'bg-rose-500',
    blue: 'bg-blue-500',
    amber: 'bg-amber-500',
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${colors[color]} text-white shadow-lg ${color === 'primary' ? 'shadow-primary-theme/20' : color === 'secondary' ? 'shadow-secondary-theme/20' : `shadow-${color}-500/20`}`}>
          <Icon size={24} />
        </div>
        {trend && (
          <span className={`text-xs font-bold px-2 py-1 rounded-full ${trend.startsWith('+') ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
            {trend}
          </span>
        )}
      </div>
      <p className="text-slate-500 text-sm font-medium mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
    </div>
  );
}

function AlertItem({ type, title, detail }: { type: 'expiry' | 'stock'; title: string; detail: string }) {
  return (
    <div className={`flex items-center gap-4 p-4 rounded-xl border-l-4 ${type === 'expiry' ? 'bg-rose-50 border-rose-500' : 'bg-amber-50 border-amber-500'}`}>
      <div className={`p-2 rounded-full ${type === 'expiry' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
        {type === 'expiry' ? <Clock size={20} /> : <Package size={20} />}
      </div>
      <div className="flex-1">
        <h5 className="font-bold text-slate-800">{title}</h5>
        <p className="text-sm text-slate-600">{detail}</p>
      </div>
      <button className="text-slate-400 hover:text-slate-600">
        <ChevronLeft size={20} />
      </button>
    </div>
  );
}
