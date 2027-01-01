/**
 * @file tenant.tsx
 * @description Screen for tenant/organization resolution. Checks subdomain/code and applies custom branding colors.
 */

import React, { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useThemeStore } from '../../src/shared/store/themeStore';
import authApi from '../../src/features/auth/api/authApi';
import useAuthStore from '../../src/shared/store/authStore';
import { AuthShell } from '../../src/features/auth/components/AuthShell';
import { Card } from '../../src/shared/components/ui/Cards';
import { FormField, PrimaryButton } from '../../src/shared/components/ui/Controls';
import { T } from '../../src/shared/components/ui/Text';

export default function TenantScreen() {
  const setTenantBranding = useThemeStore((state) => state.setTenantBranding);
  const rememberedCompanyCode = useAuthStore((state) => state.rememberedCompanyCode);
  const router = useRouter();

  const [companyCode, setCompanyCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-fill company code if remembered
  useEffect(() => {
    if (rememberedCompanyCode) {
      setCompanyCode(rememberedCompanyCode);
    }
  }, [rememberedCompanyCode]);

  const handleResolveTenant = async () => {
    if (!companyCode.trim()) {
      setError('Please enter your Company Code.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Try resolving by ID first
      const branding = await authApi.fetchBranding(companyCode.trim());
      
      if (branding && branding.id) {
        // Apply tenant-specific branding
        setTenantBranding({
          primary: branding.settings?.primaryColor,
          secondary: branding.settings?.secondaryColor,
          companyName: branding.name,
          logoUrl: branding.settings?.logoUrl,
        });

        // Navigate to login with company parameters
        router.push({
          pathname: '/(auth)/login',
          params: { companyCode: branding.id, companyName: branding.name },
        });
      } else {
        setError('Invalid Company Code. Please check and try again.');
      }
    } catch (err: any) {
      console.error('Resolve tenant error', err);
      // Fallback: try resolving as subdomain
      try {
        const brandingSub = await authApi.fetchBrandingBySubdomain(companyCode.trim().toLowerCase());
        if (brandingSub && brandingSub.id) {
          setTenantBranding({
            primary: brandingSub.settings?.primaryColor,
            secondary: brandingSub.settings?.secondaryColor,
            companyName: brandingSub.name,
            logoUrl: brandingSub.settings?.logoUrl,
          });

          router.push({
            pathname: '/(auth)/login',
            params: { companyCode: brandingSub.id, companyName: brandingSub.name },
          });
          return;
        }
      } catch (subErr) {
        console.error('Resolve subdomain fallback error', subErr);
      }
      
      setError(err?.message || 'Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Card title="Enter organization code" style={{ gap: 12 }}>
        <T muted>Enter your workspace subdomain or company registration code.</T>
        <FormField
          placeholder="e.g. COMP-DEFAULT or acme"
          value={companyCode}
          onChangeText={(text) => {
            setCompanyCode(text);
            setError('');
          }}
          error={error}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!loading}
          onSubmitEditing={handleResolveTenant}
          returnKeyType="go"
        />
        <PrimaryButton kind="blue" title="Continue to Login" onPress={handleResolveTenant} loading={loading} />
      </Card>
    </AuthShell>
  );
}
