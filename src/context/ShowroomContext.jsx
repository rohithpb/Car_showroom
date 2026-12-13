import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getInitialCachedVehicles,
  fetchVehicles,
  saveVehicle,
  removeVehicle,
  fetchLeads,
  createLead,
  updateLeadStatus,
  deleteLead,
  seedInitialVehiclesToFirestore,
} from '../services/showroomService';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';

const ShowroomContext = createContext(null);

export function ShowroomProvider({ children }) {
  const { addToast } = useToast();
  const { isAuthenticated } = useAuth();

  const [vehicles, setVehicles] = useState(() => getInitialCachedVehicles());
  const [leads, setLeads] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [dataSource, setDataSource] = useState('local');
  const [compareIds, setCompareIds] = useState([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const refreshVehicles = useCallback(async () => {
    setLoadingVehicles(true);
    try {
      const result = await fetchVehicles();
      setVehicles(result.vehicles);
      setDataSource(result.source);
    } catch (err) {
      console.error('Failed to load vehicles:', err);
      addToast('Failed to load showroom inventory', 'error');
    } finally {
      setLoadingVehicles(false);
    }
  }, [addToast]);

  const refreshLeads = useCallback(async () => {
    try {
      const list = await fetchLeads();
      setLeads(list);
    } catch (err) {
      console.error('Failed to load leads:', err);
    }
  }, []);

  useEffect(() => {
    refreshVehicles();
  }, [refreshVehicles]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshLeads();
    }
  }, [isAuthenticated, refreshLeads]);

  const upsertVehicle = async (vehicleInput, isEdit = false) => {
    const saved = await saveVehicle(vehicleInput);
    setVehicles((prev) => {
      const exists = prev.some((v) => v.id === saved.id);
      if (exists) {
        return prev.map((v) => (v.id === saved.id ? saved : v));
      }
      return [saved, ...prev];
    });
    addToast(
      isEdit
        ? `${saved.make} ${saved.model} updated successfully`
        : `${saved.make} ${saved.model} added to showroom`,
      'success'
    );
    return saved;
  };

  const duplicateVehicle = async (vehicle) => {
    const clone = {
      ...vehicle,
      id: undefined,
      sortOrder: undefined,
      model: `${vehicle.model} (Copy)`,
      name: `${vehicle.name} COPY`,
      stockNumber: `${vehicle.stockNumber || 'NFS'}-COPY`,
      vin: `${(vehicle.vin || 'VIN000000000000').slice(0, 11)}${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'Available',
      featured: false,
      createdAt: undefined,
      updatedAt: undefined,
    };
    const saved = await saveVehicle(clone);
    setVehicles((prev) => [saved, ...prev]);
    addToast(`Duplicated ${vehicle.make} ${vehicle.model}`, 'success');
    return saved;
  };

  const deleteVehicleById = async (vehicleId) => {
    const target = vehicles.find((v) => v.id === vehicleId);
    const updated = await removeVehicle(vehicleId);
    setVehicles(updated);
    setCompareIds((prev) => prev.filter((id) => id !== vehicleId));
    addToast(
      target ? `${target.make} ${target.model} deleted` : 'Vehicle deleted',
      'success'
    );
  };

  const changeVehicleStatus = async (vehicle, nextStatus) => {
    const updated = await saveVehicle({
      ...vehicle,
      status: nextStatus,
      availability: nextStatus.toUpperCase(),
    });
    setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
    addToast(`Status updated to ${nextStatus}`, 'info');
  };

  const toggleFeaturedVehicle = async (vehicle) => {
    const updated = await saveVehicle({
      ...vehicle,
      featured: !vehicle.featured,
    });
    setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
    addToast(
      updated.featured
        ? `${updated.make} ${updated.model} featured in Hero Showcase`
        : `${updated.make} ${updated.model} removed from Hero Showcase`,
      'info'
    );
  };

  const submitCustomerLead = async (leadInput) => {
    const created = await createLead(leadInput);
    setLeads((prev) => [created, ...prev]);
    addToast(
      leadInput.type === 'Test Drive'
        ? 'Test drive request submitted! Concierge will confirm shortly.'
        : leadInput.type === 'Reservation'
        ? 'Reservation hold request received!'
        : 'Custom quote request sent to showroom concierge!',
      'success'
    );
    return created;
  };

  const setLeadStatus = async (leadId, status) => {
    const updated = await updateLeadStatus(leadId, status);
    setLeads(updated);
    addToast(`Inquiry marked as ${status}`, 'info');
  };

  const removeLeadById = async (leadId) => {
    const updated = await deleteLead(leadId);
    setLeads(updated);
    addToast('Inquiry removed', 'info');
  };

  const syncSeedToFirestore = async () => {
    const seeded = await seedInitialVehiclesToFirestore();
    setVehicles(seeded);
    setDataSource('firebase');
    addToast('Seed inventory synced to Cloud Firestore (carshowroom-c5e42)', 'success');
  };

  const toggleCompareCar = (vehicleId) => {
    setCompareIds((prev) => {
      if (prev.includes(vehicleId)) {
        return prev.filter((id) => id !== vehicleId);
      }
      if (prev.length >= 3) {
        addToast('You can compare up to 3 vehicles side-by-side', 'info');
        return prev;
      }
      return [...prev, vehicleId];
    });
  };

  return (
    <ShowroomContext.Provider
      value={{
        vehicles,
        leads,
        loadingVehicles,
        dataSource,
        refreshVehicles,
        refreshLeads,
        upsertVehicle,
        duplicateVehicle,
        deleteVehicleById,
        changeVehicleStatus,
        toggleFeaturedVehicle,
        submitCustomerLead,
        setLeadStatus,
        removeLeadById,
        syncSeedToFirestore,
        compareIds,
        setCompareIds,
        toggleCompareCar,
        isCompareOpen,
        setIsCompareOpen,
      }}
    >
      {children}
    </ShowroomContext.Provider>
  );
}

export function useShowroom() {
  const ctx = useContext(ShowroomContext);
  if (!ctx) {
    throw new Error('useShowroom must be used inside ShowroomProvider');
  }
  return ctx;
}
