import React, { createContext, useContext, useState, useEffect } from 'react';
import { busApi } from '../lib/api';

const BusDataContext = createContext();

export const useBusData = () => {
    const context = useContext(BusDataContext);
    if (!context) {
        throw new Error('useBusData must be used within a BusDataProvider');
    }
    return context;
};

export const BusDataProvider = ({ children }) => {
    const [buses, setBuses] = useState({});
    const [isLoading, setIsLoading] = useState(true);

    const fetchBuses = async () => {
        try {
            const response = await busApi.getAll();
            const busMap = {};
            response.data.buses.forEach(bus => {
                busMap[bus._id] = {
                    id: bus._id,
                    number: `B-${bus.number}`,
                    routeId: bus.routeID?._id,
                    routeName: bus.routeID?.name,
                    driverName: bus.driver?.name,
                    status: bus.status,
                    tripStatus: bus.tripStatus,
                    registration: bus.registration
                };
            });
            setBuses(busMap);
        } catch (err) {
            console.error('Failed to sync bus data', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchBuses();
        // Sync every 30 seconds for metadata
        const interval = setInterval(fetchBuses, 30000);
        return () => clearInterval(interval);
    }, []);

    const updateBusStatus = async (busId, status) => {
        setBuses(prev => ({
            ...prev,
            [busId]: { ...prev[busId], status }
        }));
    };

    const updateTripStatus = async (busId, tripStatus) => {
        setBuses(prev => ({
            ...prev,
            [busId]: { ...prev[busId], tripStatus }
        }));
    };

    const updateBusLocation = async (busId, coordinates) => {
        setBuses(prev => ({
            ...prev,
            [busId]: { ...prev[busId], coordinates }
        }));
    };

    const updateBusDetails = async (busId, details) => {
        // Optimistic update
        setBuses(prev => ({
            ...prev,
            [busId]: { ...prev[busId], ...details }
        }));
    };

    return (
        <BusDataContext.Provider value={{
            buses,
            isLoading,
            refreshBuses: fetchBuses,
            updateBusDetails,
            updateBusStatus,
            updateTripStatus,
            updateBusLocation
        }}>
            {children}
        </BusDataContext.Provider>
    );
};
