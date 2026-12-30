import React, { useEffect } from 'react';
import type { InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/auth';
import { COMPANY_HEADER, useActiveCompanyStore } from '../store/activeCompany';
import { http } from '../api/http'; 
import { httpStore } from '../api/httpStore';
import { httpAuth } from '../api/httpAuth';

/**
 * Componente que intercepta todas las peticiones de Axios y adjunta 
 * el token JWT del usuario, necesario para acceder a la API de Spring Boot.
 */
const AuthAxiosProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {

    const token = useAuthStore(state => state.token);
    const isAuthenticated = useAuthStore(state => state.isAuthenticated);
    
    useEffect(() => {


        http.interceptors.request.clear();
        httpStore.interceptors.request.clear();
        httpAuth.interceptors.request.clear();

        if (isAuthenticated && token) {
            
            const requestInterceptor = (config: InternalAxiosRequestConfig) => {

                if (!config.headers.Authorization) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                const companyId = useActiveCompanyStore.getState().companyId;
                if (companyId != null && !config.headers[COMPANY_HEADER]) {
                    config.headers[COMPANY_HEADER] = String(companyId);
                }
                return config;
            };

            const errorInterceptor = (error: unknown) => {

                return Promise.reject(error);
            };


            const interceptorIdHttp = http.interceptors.request.use(requestInterceptor, errorInterceptor);
            const interceptorIdHttpStore = httpStore.interceptors.request.use(requestInterceptor, errorInterceptor);
            const interceptorIdHttpAuth = httpAuth.interceptors.request.use(requestInterceptor, errorInterceptor);


            return () => {
                http.interceptors.request.eject(interceptorIdHttp);
                httpStore.interceptors.request.eject(interceptorIdHttpStore);
                httpAuth.interceptors.request.eject(interceptorIdHttpAuth);
            };
        }
        
        return () => {};

    }, [token, isAuthenticated]);

    return <>{children}</>;
};

export default AuthAxiosProvider;