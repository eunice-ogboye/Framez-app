import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../config/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';

export default function CreatePostScreen() {
  const [content, setContent] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const { user } = useAuth();
  const navigation = useNavigation();

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need camera roll permissions to upload images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const uploadImage = async (uri: string): Promise<string | null> => {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const arrayBuffer = await new Response(blob).arrayBuffer();
      const fileExt = uri.split('.').pop();
      const fileName = `${user?.id}-${Date.now()}.${fileExt}`;
      const filePath = `posts/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('images')
        .upload(filePath, arrayBuffer, {
          contentType: `image/${fileExt}`,
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('images')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      return null;
    }
  };

  const createPost = async () => {
    if (!content.trim() && !imageUri) {
      Alert.alert('Error', 'Please add some content or an image');
      return;
    }

    setUploading(true);

    try {
      let imageUrl = null;

      if (imageUri) {
        imageUrl = await uploadImage(imageUri);
        if (!imageUrl) {
          Alert.alert('Error', 'Failed to upload image');
          setUploading(false);
          return;
        }
      }

      const { error } = await supabase.from('posts').insert([
        {
          user_id: user?.id,
          content: content.trim(),
          image_url: imageUrl,
        },
      ]);

      if (error) throw error;

      Alert.alert('Success', 'Post created!');
      setContent('');
      setImageUri(null);
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-purple-50">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 pt-12 pb-4 px-4 flex-row justify-between items-center">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text className="text-primary font-semibold text-base">Cancel</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-800">Create Post</Text>
        <TouchableOpacity onPress={createPost} disabled={uploading}>
          <Text className={`font-semibold text-base ${uploading ? 'text-gray-400' : 'text-primary'}`}>
            Post
          </Text>
        </TouchableOpacity>
      </View>

      <View className="p-4">
        {/* Content Input */}
        <View className="bg-white rounded-2xl p-4 mb-4">
          <TextInput
            className="text-gray-800 text-base min-h-32"
            placeholder="What's on your mind?"
            placeholderTextColor="#9CA3AF"
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />
        </View>

        {/* Image Preview */}
        {imageUri && (
          <View className="bg-white rounded-2xl p-2 mb-4">
            <Image
              source={{ uri: imageUri }}
              className="w-full h-64 rounded-xl"
              resizeMode="cover"
            />
            <TouchableOpacity
              className="absolute top-4 right-4 bg-red-500 rounded-full p-2"
              onPress={() => setImageUri(null)}
            >
              <Text className="text-white font-bold">✕</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Add Image Button */}
        <TouchableOpacity
          className="bg-white rounded-2xl p-4 flex-row items-center justify-center mb-4"
          onPress={pickImage}
          disabled={uploading}
        >
          <Text className="text-2xl mr-2">📷</Text>
          <Text className="text-primary font-semibold text-base">
            {imageUri ? 'Change Image' : 'Add Image'}
          </Text>
        </TouchableOpacity>

        {/* Loading */}
        {uploading && (
          <View className="bg-white rounded-2xl p-6 items-center">
            <ActivityIndicator size="large" color="#9333EA" />
            <Text className="text-gray-600 mt-2">Creating post...</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}