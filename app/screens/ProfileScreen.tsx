import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { supabase } from '../config/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Post } from '../types';
import PostCard from '../components/PostCard';

export default function ProfileScreen() {
  const { user, profile, signOut } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchUserPosts();
    }
  }, [user]);

  const fetchUserPosts = async () => {
    try {
      const { data: postsData, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles:user_id (
            id,
            username,
            full_name,
            avatar_url
          )
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch likes and comments count for each post
      const postsWithStats = await Promise.all(
        (postsData || []).map(async (post) => {
          const { count: likesCount } = await supabase
            .from('likes')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);

          const { data: userLike } = await supabase
            .from('likes')
            .select('id')
            .eq('post_id', post.id)
            .eq('user_id', user?.id || '')
            .single();

          const { count: commentsCount } = await supabase
            .from('comments')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);

          return {
            ...post,
            likesCount: likesCount || 0,
            commentsCount: commentsCount || 0,
            isLiked: !!userLike,
          };
        })
      );

      setPosts(postsWithStats);
    } catch (error) {
      console.error('Error fetching user posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', onPress: signOut, style: 'destructive' },
      ]
    );
  };

  const handleLikeUpdate = (postId: string, isLiked: boolean, likesCount: number) => {
    setPosts((prevPosts) =>
      prevPosts.map((post) =>
        post.id === postId ? { ...post, isLiked, likesCount } : post
      )
    );
  };

  if (loading) {
    return (
      <View className="flex-1 bg-purple-50 justify-center items-center">
        <ActivityIndicator size="large" color="#9333EA" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-purple-50">
      {/* Header */}
      <View className="bg-white border-b border-gray-200 pt-12 pb-4 px-4">
        <Text className="text-2xl font-bold text-primary">Profile</Text>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View className="bg-white m-4 rounded-2xl p-6">
            {/* Profile Info */}
            <View className="items-center mb-6">
              <View className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-secondary items-center justify-center mb-4">
                <Text className="text-white text-4xl font-bold">
                  {profile?.full_name?.charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text className="text-2xl font-bold text-gray-800">
                {profile?.full_name}
              </Text>
              <Text className="text-gray-500 text-base">@{profile?.username}</Text>
              {profile?.bio && (
                <Text className="text-gray-600 text-center mt-2">{profile.bio}</Text>
              )}
            </View>

            {/* Stats */}
            <View className="flex-row justify-around py-4 border-t border-b border-gray-200">
              <View className="items-center">
                <Text className="text-2xl font-bold text-primary">{posts.length}</Text>
                <Text className="text-gray-500">Posts</Text>
              </View>
              <View className="items-center">
                <Text className="text-2xl font-bold text-primary">
                  {posts.reduce((acc, post) => acc + (post.likesCount || 0), 0)}
                </Text>
                <Text className="text-gray-500">Likes</Text>
              </View>
              <View className="items-center">
                <Text className="text-2xl font-bold text-primary">
                  {posts.reduce((acc, post) => acc + (post.commentsCount || 0), 0)}
                </Text>
                <Text className="text-gray-500">Comments</Text>
              </View>
            </View>

            {/* Sign Out Button */}
            <TouchableOpacity
              className="bg-red-500 rounded-xl p-4 mt-4"
              onPress={handleSignOut}
            >
              <Text className="text-white text-center font-bold text-base">
                Sign Out
              </Text>
            </TouchableOpacity>

            {/* Posts Header */}
            <Text className="text-xl font-bold text-gray-800 mt-6 mb-2">
              My Posts
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <PostCard post={item} onLikeUpdate={handleLikeUpdate} />
        )}
        ListEmptyComponent={
          <View className="items-center py-10">
            <Text className="text-4xl mb-2">📝</Text>
            <Text className="text-gray-500">No posts yet</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}