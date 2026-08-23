import { router } from 'expo-router';
import {
  Calendar,
  Car,
  CheckCircle2,
  Heart,
  LogIn,
  MessageCircle,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dimensions,
  Modal,
  Pressable,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useAuthModalStore } from '@/stores/authModalStore';

const { width } = Dimensions.get('window');

export function GuestGateModal() {
  const { t } = useTranslation();
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const { isOpen, title, description, actionName, closeAuthModal } =
    useAuthModalStore();

  if (!isOpen) return null;

  const handleLogin = () => {
    closeAuthModal();
    router.push('/(auth)/login');
  };

  const handleRegister = () => {
    closeAuthModal();
    router.push('/(auth)/register');
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={closeAuthModal}
    >
      <TouchableWithoutFeedback onPress={closeAuthModal}>
        <View className="flex-1 items-center justify-center bg-black/70 px-4">
          <TouchableWithoutFeedback>
            <Card className="w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-2xl">
              {/* Header with Close */}
              <View className="flex-row items-center justify-between pb-3">
                <View className="flex-row items-center gap-2">
                  <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary/10">
                    <Car size={22} color={primaryColor} />
                  </View>
                  <View>
                    <View className="flex-row items-center gap-1">
                      <Text className="text-xs font-bold uppercase tracking-wider text-primary">
                        Carz Iraq
                      </Text>
                      <Sparkles size={12} color="#FBBF24" />
                    </View>
                    <Text variant="heading" className="font-bold text-foreground">
                      {title}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={closeAuthModal}
                  className="rounded-full p-2 hover:bg-muted"
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <X size={20} color={mutedColor} />
                </TouchableOpacity>
              </View>

              {/* Description */}
              <Text className="text-sm text-muted-foreground leading-relaxed pt-1">
                {description}
              </Text>

              {/* Value Highlights */}
              <View className="my-5 gap-2.5 rounded-2xl bg-muted/40 p-4 border border-border/50">
                <View className="flex-row items-center gap-2.5">
                  <Heart size={16} color={primaryColor} />
                  <Text className="text-xs text-foreground font-medium flex-1">
                    Save favorite cars & sync across devices
                  </Text>
                </View>

                <View className="flex-row items-center gap-2.5">
                  <MessageCircle size={16} color={primaryColor} />
                  <Text className="text-xs text-foreground font-medium flex-1">
                    Direct chat with verified dealerships in Iraq
                  </Text>
                </View>

                <View className="flex-row items-center gap-2.5">
                  <Calendar size={16} color={primaryColor} />
                  <Text className="text-xs text-foreground font-medium flex-1">
                    Instant showroom visits & test drive bookings
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <View className="gap-2.5">
                <Button
                  variant="default"
                  size="lg"
                  className="w-full flex-row items-center justify-center gap-2"
                  onPress={handleLogin}
                >
                  <LogIn size={18} color="#FFFFFF" />
                  <Text className="font-bold text-white">
                    {t('auth.login.title', 'Sign In')}
                  </Text>
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  className="w-full flex-row items-center justify-center gap-2"
                  onPress={handleRegister}
                >
                  <UserPlus size={18} color={primaryColor} />
                  <Text className="font-semibold text-foreground">
                    {t('auth.register.title', 'Create Free Account')}
                  </Text>
                </Button>

                <TouchableOpacity
                  onPress={closeAuthModal}
                  className="items-center justify-center py-2.5"
                  activeOpacity={0.7}
                >
                  <Text className="text-xs font-semibold text-muted-foreground">
                    Continue Browsing as Guest
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
